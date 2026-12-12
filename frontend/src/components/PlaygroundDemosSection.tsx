import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRight, Check, Copy, Terminal } from "lucide-react";
import {
  analyzeResumePdf,
  askDocumentPdf,
  type DocQAResult,
  type ResuMetricsResult,
} from "../lib/chat-api";
import { Section } from "./ui/Section";
import { Reveal } from "./ui/Reveal";
import { ScoreGauge } from "./ui/ScoreGauge";
import { PdfDropzone } from "./ui/PdfDropzone";
import { StreamingText } from "./StreamingText";

type DemoTab = "resumetrics" | "docqa";

interface PlaygroundDemosSectionProps {
  onInference?: (latencyMs: number) => void;
}

export function PlaygroundDemosSection({ onInference }: PlaygroundDemosSectionProps) {
  const [activeTab, setActiveTab] = useState<DemoTab>("resumetrics");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [role, setRole] = useState("Software & AI Engineer");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvResult, setCvResult] = useState<ResuMetricsResult | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const [docFile, setDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState("");
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<DocQAResult | null>(null);

  const tabs: { id: DemoTab; label: string }[] = [
    { id: "resumetrics", label: "resumetrics.sh" },
    { id: "docqa", label: "doc-qa.sh" },
  ];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = (idx + 1) % tabs.length;
      setActiveTab(tabs[next].id);
      tabRefs.current[next]?.focus();
    }
  };

  const handleAnalyzeCV = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cvFile || cvLoading) return;
    setCvLoading(true);
    setCvError(null);
    try {
      const res = await analyzeResumePdf(cvFile, role || "Software & AI Engineer");
      setCvResult(res);
      onInference?.(res.latency_ms);
    } catch (err) {
      setCvError(err instanceof Error ? err.message : "Unable to analyze resume PDF.");
    } finally {
      setCvLoading(false);
    }
  };

  const handleAskDoc = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!docFile || !docQuestion.trim() || docLoading) return;
    setDocLoading(true);
    setDocError(null);
    try {
      const res = await askDocumentPdf(docFile, docQuestion);
      setDocResult(res);
      onInference?.(res.latency_ms);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : "Unable to query PDF document.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleCopyRewrite = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <Section
      id="demos"
      headingId="demos-heading"
      title="Try It"
      description="Drop a PDF to test structured ATS resume screening or grounded document Q&A, powered by FastAPI and Groq."
    >
      <Reveal delayMs={80}>
        {/* Theme-aware Terminal Window (light ivory/oat in light mode, near-black in dark mode) */}
        <div className="surface-elevated overflow-hidden rounded-[16px] text-ink">
          {/* Terminal Window Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider bg-surface-muted/70 px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              </div>

              <div
                role="tablist"
                aria-label="Interactive terminal tools"
                className="inline-flex items-center gap-1"
              >
                {tabs.map((tab, idx) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      id={`demo-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`demo-panel-${tab.id}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setActiveTab(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1 font-mono text-xs transition-colors cursor-pointer ${
                        isActive
                          ? "bg-canvas font-medium text-ink"
                          : "text-ink-subtle hover:text-ink"
                      }`}
                    >
                      <Terminal className="h-3 w-3 text-[#b8502e] dark:text-[#e89572]" strokeWidth={1.75} aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {activeTab === "resumetrics" ? (
            <div
              id="demo-panel-resumetrics"
              role="tabpanel"
              aria-labelledby="demo-tab-resumetrics"
              className="grid grid-cols-1 divide-y divide-divider lg:grid-cols-12 lg:divide-x lg:divide-y-0"
            >
              {/* Left Pane: stdin */}
              <form
                onSubmit={handleAnalyzeCV}
                className="space-y-5 p-5 sm:p-6 lg:col-span-6"
              >
                <div className="space-y-2">
                  <label htmlFor="cv-role" className="flex items-center gap-2 font-mono text-xs text-ink-subtle">
                    <span className="text-[#b8502e] dark:text-[#e89572]" aria-hidden="true">$</span>
                    <span className="text-[#2c5aa0] dark:text-[#82b1ee]">--role</span>
                    <span>target position</span>
                  </label>
                  <input
                    id="cv-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Software & AI Engineer"
                    className="composer-field min-h-[42px] w-full rounded-[10px] px-3.5 font-mono text-base text-ink placeholder:text-ink-subtle focus:outline-none sm:text-xs"
                  />
                </div>

                <PdfDropzone
                  id="cv-pdf-upload"
                  flagLabel="--pdf"
                  label="resume file"
                  helperText="text-based pdf · max 5 mb"
                  file={cvFile}
                  onFileChange={setCvFile}
                  onError={setCvError}
                />

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={cvLoading || !cvFile}
                    className="group btn-press inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-accent py-2 pl-4 pr-4 font-mono text-xs font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                  >
                    <span>{cvLoading ? "evaluating pdf…" : "run resumetrics"}</span>
                    {!cvLoading && (
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>
              </form>

              {/* Right Pane: stdout */}
              <div className="flex flex-col justify-between bg-canvas/70 p-5 sm:p-6 lg:col-span-6">
                {cvLoading ? (
                  <div className="space-y-4 font-mono text-xs" role="status" aria-label="Analyzing resume PDF">
                    <p className="text-ink-subtle">stdout · running</p>
                    <div className="space-y-1.5 text-ink-muted">
                      <p><span className="text-[#2c5aa0] dark:text-[#82b1ee]">[parse]</span> extracting text from {cvFile?.name}…</p>
                      <p><span className="text-[#b8502e] dark:text-[#e89572]">[groq]</span> evaluating against "{role || "Software & AI Engineer"}"…</p>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="skeleton-line h-3.5 w-11/12 rounded-md" />
                      <div className="skeleton-line h-3.5 w-4/5 rounded-md" />
                      <div className="skeleton-line h-3.5 w-3/4 rounded-md" />
                    </div>
                  </div>
                ) : cvError ? (
                  <div role="alert" className="space-y-2 font-mono text-xs">
                    <p className="text-[#b8502e] dark:text-[#e89572]">stderr · error</p>
                    <p className="leading-[1.6] text-ink-muted">{cvError}</p>
                  </div>
                ) : cvResult ? (
                  <div className="animate-msg-enter space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-3 font-mono text-xs">
                      <span className="text-[#2b7252] dark:text-[#7ac49a]">
                        200 OK
                        {cvResult.filename ? ` · ${cvResult.filename}` : ""}
                        {cvResult.pages ? ` (${cvResult.pages}p)` : ""}
                      </span>
                      <span className="tabular-nums text-ink-subtle">
                        {cvResult.latency_ms} ms
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <ScoreGauge key={`${cvResult.score}-${cvResult.latency_ms}`} score={cvResult.score} />
                      <div className="space-y-0.5">
                        <p className="font-mono text-xs uppercase tracking-[0.05em] text-ink-subtle">
                          ATS Readiness
                        </p>
                        <p className="text-sm font-medium text-ink">
                          {cvResult.score >= 80
                            ? "Strong quantified impact"
                            : cvResult.score >= 60
                              ? "Good base — add metrics"
                              : "Needs clearer outcomes"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <h4 className="font-mono text-xs uppercase tracking-[0.05em] text-[#2b7252] dark:text-[#7ac49a]">
                          + Strengths
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-[1.6] text-ink-muted">
                          {cvResult.strengths.map((s) => (
                            <li key={s}>+ {s}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="font-mono text-xs uppercase tracking-[0.05em] text-[#8a5a19] dark:text-[#e2b46b]">
                          ! Improvements
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-[1.6] text-ink-muted">
                          {cvResult.improvements.map((imp) => (
                            <li key={imp}>! {imp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="surface-inset rounded-[10px] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs uppercase tracking-[0.05em] text-[#2c5aa0] dark:text-[#82b1ee]">
                          suggested_rewrite
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyRewrite(cvResult.rewritten_bullet)}
                          className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 font-mono text-xs text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
                        >
                          {copiedRewrite ? (
                            <>
                              <Check className="animate-icon-swap h-3.5 w-3.5 text-[#2b7252] dark:text-[#7ac49a]" strokeWidth={2} aria-hidden="true" />
                              <span>copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              <span>copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-2 text-sm leading-[1.6] text-ink-muted">
                        {cvResult.rewritten_bullet}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-between gap-6 font-mono text-xs">
                    <div className="space-y-2.5">
                      <p className="uppercase tracking-[0.05em] text-ink-subtle">stdout · idle</p>
                      <div className="space-y-1.5 leading-[1.7] text-ink-muted">
                        <p>
                          <span className="text-[#2b7252] dark:text-[#7ac49a]">$</span> waiting for resume pdf input…
                        </p>
                        <p className="text-ink-subtle">
                          &gt; model: <span className="text-ink-muted">openai/gpt-oss-120b</span>
                        </p>
                        <p className="text-ink-subtle">
                          &gt; output: <span className="text-ink-muted">score, strengths, improvements, rewrite</span>
                        </p>
                      </div>
                    </div>
                    <p className="text-ink-subtle">
                      Tip: upload a text-based CV PDF on the left, then press <span className="text-ink">run resumetrics</span>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div
              id="demo-panel-docqa"
              role="tabpanel"
              aria-labelledby="demo-tab-docqa"
              className="grid grid-cols-1 divide-y divide-divider lg:grid-cols-12 lg:divide-x lg:divide-y-0"
            >
              {/* Left Pane: stdin */}
              <form
                onSubmit={handleAskDoc}
                className="space-y-5 p-5 sm:p-6 lg:col-span-6"
              >
                <PdfDropzone
                  id="doc-pdf-upload"
                  flagLabel="--pdf"
                  label="source document"
                  helperText="text-based pdf · max 5 mb"
                  file={docFile}
                  onFileChange={setDocFile}
                  onError={setDocError}
                />

                <div className="space-y-2">
                  <label htmlFor="doc-question" className="flex items-center gap-2 font-mono text-xs text-ink-subtle">
                    <span className="text-[#b8502e] dark:text-[#e89572]" aria-hidden="true">$</span>
                    <span className="text-[#2c5aa0] dark:text-[#82b1ee]">--ask</span>
                    <span>question</span>
                  </label>
                  <input
                    id="doc-question"
                    type="text"
                    value={docQuestion}
                    onChange={(e) => setDocQuestion(e.target.value)}
                    placeholder="Ask something strictly answered by the uploaded PDF…"
                    className="composer-field min-h-[42px] w-full rounded-[10px] px-3.5 font-mono text-base text-ink placeholder:text-ink-subtle focus:outline-none sm:text-xs"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={
                      docLoading ||
                      !docFile ||
                      docQuestion.trim().length < 3
                    }
                    className="group btn-press inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-accent py-2 pl-4 pr-4 font-mono text-xs font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                  >
                    <span>{docLoading ? "querying pdf…" : "run doc-qa"}</span>
                    {!docLoading && (
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>
              </form>

              {/* Right Pane: stdout */}
              <div className="flex flex-col justify-between bg-canvas/70 p-5 sm:p-6 lg:col-span-6">
                {docLoading ? (
                  <div className="space-y-4 font-mono text-xs" role="status" aria-label="Querying PDF document">
                    <p className="text-ink-subtle">stdout · running</p>
                    <div className="space-y-1.5 text-ink-muted">
                      <p><span className="text-[#2c5aa0] dark:text-[#82b1ee]">[parse]</span> reading {docFile?.name}…</p>
                      <p><span className="text-[#b8502e] dark:text-[#e89572]">[groq]</span> verifying grounded answer…</p>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="skeleton-line h-3.5 w-11/12 rounded-md" />
                      <div className="skeleton-line h-3.5 w-4/5 rounded-md" />
                    </div>
                  </div>
                ) : docError ? (
                  <div role="alert" className="space-y-2 font-mono text-xs">
                    <p className="text-[#b8502e] dark:text-[#e89572]">stderr · error</p>
                    <p className="leading-[1.6] text-ink-muted">{docError}</p>
                  </div>
                ) : docResult ? (
                  <div className="animate-msg-enter space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-3 font-mono text-xs">
                      <span className={docResult.grounded ? "text-[#2b7252] dark:text-[#7ac49a]" : "text-[#b8502e] dark:text-[#e89572]"}>
                        {docResult.grounded ? "[GROUNDED]" : "[NOT IN PDF / BLOCKED]"}
                        {docResult.filename ? ` · ${docResult.filename}` : ""}
                        {docResult.pages ? ` (${docResult.pages}p)` : ""}
                      </span>
                      <span className="tabular-nums text-ink-subtle">
                        {docResult.latency_ms} ms
                      </span>
                    </div>

                    <div className="surface-inset rounded-[10px] p-4 text-sm text-ink-muted">
                      <StreamingText
                        key={docResult.answer}
                        text={docResult.answer}
                        animate={true}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-between gap-6 font-mono text-xs">
                    <div className="space-y-2.5">
                      <p className="uppercase tracking-[0.05em] text-ink-subtle">stdout · idle</p>
                      <div className="space-y-1.5 leading-[1.7] text-ink-muted">
                        <p>
                          <span className="text-[#2b7252] dark:text-[#7ac49a]">$</span> waiting for pdf + question…
                        </p>
                        <p className="text-ink-subtle">
                          &gt; policy: <span className="text-ink-muted">strictly grounded in uploaded file</span>
                        </p>
                        <p className="text-ink-subtle">
                          &gt; guardrails: <span className="text-ink-muted">out-of-context &amp; prompt-injection refusal</span>
                        </p>
                      </div>
                    </div>
                    <p className="text-ink-subtle">
                      Tip: upload any PDF, enter a question, and press <span className="text-ink">run doc-qa</span>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Reveal>
    </Section>
  );
}
