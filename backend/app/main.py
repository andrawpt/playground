import io
import json
import re
import time
from typing import Any, Literal

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pypdf import PdfReader

from app.config import ALLOWED_ORIGINS, GROQ_API_KEY, GROQ_API_URL, GROQ_MODEL
from app.prompts import (
    SYSTEM_PROMPT,
    infer_source,
    is_prompt_injection,
    refusal_message,
)

MAX_PDF_BYTES = 5 * 1024 * 1024  # 5 MB

app = FastAPI(title="Andrawpt AI Playground Backend", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    messages: list[ChatMessageIn] = Field(..., min_length=1, max_length=20)


class ChatSourceOut(BaseModel):
    label: str
    href: str


class ChatResponse(BaseModel):
    reply: str
    model: str
    latency_ms: int
    source: ChatSourceOut | None = None


class ResuMetricsRequest(BaseModel):
    text: str = Field(..., min_length=15, max_length=4000)
    role: str = Field(default="Software / AI Engineer", max_length=120)


class ResuMetricsResponse(BaseModel):
    score: int = Field(..., ge=0, le=100)
    strengths: list[str]
    improvements: list[str]
    rewritten_bullet: str
    model: str
    latency_ms: int
    filename: str | None = None
    pages: int | None = None


class DocQARequest(BaseModel):
    context: str = Field(..., min_length=20, max_length=5000)
    question: str = Field(..., min_length=3, max_length=500)


class DocQAResponse(BaseModel):
    answer: str
    grounded: bool
    model: str
    latency_ms: int
    filename: str | None = None
    pages: int | None = None


async def extract_pdf_text(upload: UploadFile, max_chars: int = 12000) -> tuple[str, int, str]:
    filename = (upload.filename or "document.pdf").strip()
    is_pdf_name = filename.lower().endswith(".pdf")
    is_pdf_type = (upload.content_type or "").lower() in ("application/pdf", "application/x-pdf", "")
    if not is_pdf_name and not is_pdf_type:
        raise HTTPException(status_code=400, detail="Only PDF files (.pdf) are supported.")

    raw_bytes = await upload.read(MAX_PDF_BYTES + 1)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(raw_bytes) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF file exceeds the 5 MB size limit.")
    if not raw_bytes.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
        pages = len(reader.pages)
        chunks: list[str] = []
        total_len = 0
        for page in reader.pages:
            page_text = (page.extract_text() or "").strip()
            if page_text:
                chunks.append(page_text)
                total_len += len(page_text)
                if total_len >= max_chars:
                    break
        extracted = "\n\n".join(chunks).strip()[:max_chars]
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Failed to read PDF file. Make sure it is not encrypted or corrupted.",
        ) from exc

    if len(extracted) < 20:
        raise HTTPException(
            status_code=400,
            detail="Could not extract enough text from this PDF. Please upload a text-based PDF (not a scanned image).",
        )

    return extracted, pages, filename


async def call_groq(
    messages: list[dict[str, str]],
    *,
    temperature: float = 0.2,
    max_completion_tokens: int = 512,
    json_mode: bool = False,
) -> tuple[str, int]:
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="GROQ_API_KEY is not configured on the backend.",
        )

    body: dict[str, Any] = {
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": temperature,
        "max_completion_tokens": max_completion_tokens,
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}

    started = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json=body,
            )
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Groq API request timed out.") from exc
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail="Unable to reach Groq API.") from exc

    latency_ms = int((time.perf_counter() - started) * 1000)

    if response.status_code == 429:
        raise HTTPException(
            status_code=429,
            detail="Rate limit reached on Groq API. Please retry shortly.",
        )
    if response.status_code >= 400:
        raise HTTPException(
            status_code=502,
            detail=f"Groq API error ({response.status_code}).",
        )

    data = response.json()
    choices = data.get("choices") or []
    content = (
        choices[0].get("message", {}).get("content", "").strip()
        if choices
        else ""
    )
    if not content:
        raise HTTPException(status_code=502, detail="Empty response from Groq API.")

    return content, latency_ms


async def run_resumetrics_evaluation(
    resume_text: str,
    role: str,
    *,
    filename: str | None = None,
    pages: int | None = None,
) -> ResuMetricsResponse:
    if is_prompt_injection(resume_text) or is_prompt_injection(role):
        raise HTTPException(
            status_code=400,
            detail="Input rejected by safety guardrails. Please upload a valid resume.",
        )

    system_msg = (
        "You are ResuMetrics, an ATS and technical resume evaluator. "
        "Evaluate the user's resume text for the target role. "
        "Return ONLY valid JSON with these exact keys:\n"
        '{"score": <integer 0-100>, "strengths": [<2-3 short strings>], '
        '"improvements": [<2-3 actionable short strings>], '
        '"rewritten_bullet": "<1 strong quantified bullet rewrite based on their experience>"}\n'
        "Match the language of the resume text (Indonesian or English)."
    )

    raw, latency_ms = await call_groq(
        [
            {"role": "system", "content": system_msg},
            {
                "role": "user",
                "content": f"Target role: {role.strip()}\n\nResume content:\n{resume_text.strip()}",
            },
        ],
        temperature=0.2,
        max_completion_tokens=600,
        json_mode=True,
    )

    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip())
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail="Model returned invalid JSON.") from exc

    score = max(0, min(100, int(parsed.get("score", 70))))
    strengths = [str(s).strip() for s in (parsed.get("strengths") or []) if str(s).strip()][:3]
    improvements = [str(s).strip() for s in (parsed.get("improvements") or []) if str(s).strip()][:3]
    rewritten = str(parsed.get("rewritten_bullet") or "").strip()

    return ResuMetricsResponse(
        score=score,
        strengths=strengths or ["Clear technical context provided."],
        improvements=improvements or ["Add measurable outcomes and metrics."],
        rewritten_bullet=rewritten or "Quantify project impact with latency, scale, or accuracy metrics.",
        model=GROQ_MODEL,
        latency_ms=latency_ms,
        filename=filename,
        pages=pages,
    )


async def run_document_qa(
    context_text: str,
    question: str,
    *,
    filename: str | None = None,
    pages: int | None = None,
) -> DocQAResponse:
    if is_prompt_injection(question):
        return DocQAResponse(
            answer=refusal_message(question),
            grounded=False,
            model=GROQ_MODEL,
            latency_ms=0,
            filename=filename,
            pages=pages,
        )

    system_msg = (
        "You are a grounded Document Q&A assistant (mini AIssistant). "
        "Answer the user's question using ONLY the provided document content. "
        "Never use outside knowledge. If the answer is not present in the document, "
        "explicitly say that the provided document does not contain that information. "
        "Keep the answer concise and well-formatted. Match the question's language."
    )

    answer, latency_ms = await call_groq(
        [
            {"role": "system", "content": system_msg},
            {
                "role": "user",
                "content": f"Document:\n\"\"\"\n{context_text.strip()}\n\"\"\"\n\nQuestion: {question.strip()}",
            },
        ],
        temperature=0.1,
        max_completion_tokens=450,
    )

    not_found = bool(
        re.search(
            r"(tidak (disebutkan|terdapat|memuat|ada)|does not (mention|contain)|not (mentioned|found|present) in)",
            answer,
            re.IGNORECASE,
        )
    )

    return DocQAResponse(
        answer=answer,
        grounded=not not_found,
        model=GROQ_MODEL,
        latency_ms=latency_ms,
        filename=filename,
        pages=pages,
    )


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "model": GROQ_MODEL,
        "configured": bool(GROQ_API_KEY),
    }


@app.post("/api/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    recent_messages = [
        {"role": m.role, "content": m.content.strip()}
        for m in payload.messages[-10:]
    ]
    last_user_query = next(
        (m["content"] for m in reversed(recent_messages) if m["role"] == "user"),
        "",
    )

    if is_prompt_injection(last_user_query):
        return ChatResponse(
            reply=refusal_message(last_user_query),
            model=GROQ_MODEL,
            latency_ms=0,
            source=None,
        )

    reply_text, latency_ms = await call_groq(
        [{"role": "system", "content": SYSTEM_PROMPT}, *recent_messages],
        temperature=0.3,
        max_completion_tokens=256,
    )

    inferred = infer_source(last_user_query)
    return ChatResponse(
        reply=reply_text,
        model=GROQ_MODEL,
        latency_ms=latency_ms,
        source=ChatSourceOut(**inferred) if inferred else None,
    )


@app.post("/api/resumetrics", response_model=ResuMetricsResponse)
async def analyze_resume(payload: ResuMetricsRequest):
    return await run_resumetrics_evaluation(payload.text, payload.role)


@app.post("/api/resumetrics/pdf", response_model=ResuMetricsResponse)
async def analyze_resume_pdf(
    file: UploadFile = File(...),
    role: str = Form("Software & AI Engineer"),
):
    extracted, pages, filename = await extract_pdf_text(file, max_chars=12000)
    return await run_resumetrics_evaluation(
        extracted,
        role[:120] or "Software & AI Engineer",
        filename=filename,
        pages=pages,
    )


@app.post("/api/doc-qa", response_model=DocQAResponse)
async def document_qa(payload: DocQARequest):
    return await run_document_qa(payload.context, payload.question)


@app.post("/api/doc-qa/pdf", response_model=DocQAResponse)
async def document_qa_pdf(
    file: UploadFile = File(...),
    question: str = Form(...),
):
    clean_question = question.strip()
    if len(clean_question) < 3:
        raise HTTPException(status_code=400, detail="Please enter a question (at least 3 characters).")
    if len(clean_question) > 500:
        raise HTTPException(status_code=400, detail="Question is too long (max 500 characters).")

    extracted, pages, filename = await extract_pdf_text(file, max_chars=14000)
    return await run_document_qa(
        extracted,
        clean_question,
        filename=filename,
        pages=pages,
    )
