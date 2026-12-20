import type { ChatMessage, ChatSource } from "../data/assistant";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

interface BackendChatResponse {
  reply: string;
  model: string;
  latency_ms?: number;
  source?: ChatSource | null;
}

export interface HealthResponse {
  status: string;
  model: string;
  configured: boolean;
}

export interface ResuMetricsResult {
  score: number;
  strengths: string[];
  improvements: string[];
  rewritten_bullet: string;
  model: string;
  latency_ms: number;
  filename?: string | null;
  pages?: number | null;
}

export interface DocQAResult {
  answer: string;
  grounded: boolean;
  model: string;
  latency_ms: number;
  filename?: string | null;
  pages?: number | null;
}

async function parseError(response: Response): Promise<string> {
  let detail = `Request failed (${response.status})`;
  try {
    const err = (await response.json()) as { detail?: string };
    if (err.detail) detail = err.detail;
  } catch {
    // Keep default status error message
  }
  return detail;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/api/health`, { signal });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as HealthResponse;
}

export async function requestChatReply(
  messages: ChatMessage[],
  signal?: AbortSignal
): Promise<{ content: string; source?: ChatSource; latency_ms?: number }> {
  const payload = {
    messages: messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content })),
  };

  const response = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) throw new Error(await parseError(response));

  const data = (await response.json()) as BackendChatResponse;
  return {
    content: data.reply,
    source: data.source ?? undefined,
    latency_ms: data.latency_ms,
  };
}

export async function analyzeResumePdf(
  file: File,
  role: string,
  signal?: AbortSignal
): Promise<ResuMetricsResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("role", role || "Software & AI Engineer");

  const response = await fetch(`${API_BASE}/api/resumetrics/pdf`, {
    method: "POST",
    body: form,
    signal,
  });

  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as ResuMetricsResult;
}

export async function askDocumentPdf(
  file: File,
  question: string,
  signal?: AbortSignal
): Promise<DocQAResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("question", question);

  const response = await fetch(`${API_BASE}/api/doc-qa/pdf`, {
    method: "POST",
    body: form,
    signal,
  });

  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as DocQAResult;
}
