import { useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, FolderGit2, Terminal } from "lucide-react";
import type { RepoProject, TerminalOS } from "../data/portfolio";

const SUBCOMMAND_PARENTS = new Set(["git", "brew", "winget", "pip", "npm"]);
const OPERATORS = new Set(["&&", "||", "|", ";"]);

function renderHighlightedCommand(command: string): ReactNode[] {
  const parts = command.split(/(\s+)/);
  let expectCommand = true;
  let expectSubcommand = false;

  return parts.map((part, idx) => {
    if (!part || /^\s+$/.test(part)) {
      return <span key={idx}>{part}</span>;
    }

    if (OPERATORS.has(part)) {
      expectCommand = true;
      expectSubcommand = false;
      return (
        <span key={idx} className="text-ink-subtle">
          {part}
        </span>
      );
    }

    if (expectCommand) {
      expectCommand = false;
      expectSubcommand = SUBCOMMAND_PARENTS.has(part);
      return (
        <span key={idx} className="font-medium text-[#b8502e] dark:text-[#e89572]">
          {part}
        </span>
      );
    }

    if (expectSubcommand && !part.startsWith("-")) {
      expectSubcommand = false;
      return (
        <span key={idx} className="font-medium text-ink">
          {part}
        </span>
      );
    }

    expectSubcommand = false;

    if (part.startsWith("-")) {
      return (
        <span key={idx} className="text-[#2c5aa0] dark:text-[#82b1ee]">
          {part}
        </span>
      );
    }

    if (
      part.startsWith("http://") ||
      part.startsWith("https://") ||
      part.includes("/") ||
      part.includes("\\") ||
      part.startsWith(".") ||
      part.endsWith(".txt") ||
      part.includes(":")
    ) {
      return (
        <span key={idx} className="text-[#2b7252] dark:text-[#7ac49a]">
          {part}
        </span>
      );
    }

    if (/^\d+$/.test(part)) {
      return (
        <span key={idx} className="tabular-nums text-[#8a5a19] dark:text-[#e2b46b]">
          {part}
        </span>
      );
    }

    return (
      <span key={idx} className="text-ink-muted">
        {part}
      </span>
    );
  });
}

interface RepoGuidePageProps {
  project: RepoProject;
  os: TerminalOS;
}

export function RepoGuidePage({
  project,
  os,
}: RepoGuidePageProps) {
  const [copiedStep, setCopiedStep] = useState<number | null>(null);
  const promptSymbol = os === "windows" ? ">" : "$";

  const handleCopyStep = async (stepIndex: number, commands: string[]) => {
    try {
      await navigator.clipboard.writeText(commands.join("\n"));
      setCopiedStep(stepIndex);
      setTimeout(() => {
        setCopiedStep((prev) => (prev === stepIndex ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Hero Header */}
      <header className="space-y-5">
        <div className="animate-hero-enter space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-ink-muted">
              <FolderGit2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {project.repoPath}
            </span>
          </div>

          <h1 className="text-[clamp(1.875rem,3.4vw,2.625rem)] font-normal tracking-[-0.015em] leading-[1.18] text-ink">
            {project.name}
          </h1>
        </div>

        <p
          className="animate-hero-enter max-w-[65ch] text-base leading-[1.6] text-ink-muted"
          style={{ animationDelay: "80ms" }}
        >
          {project.quickstart.overview}
        </p>

        <div
          className="animate-hero-enter flex flex-wrap items-center gap-3 pt-1"
          style={{ animationDelay: "150ms" }}
        >
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-accent py-2 pl-5 pr-4 text-sm font-medium text-on-accent hover:opacity-90"
          >
            <span>Open on GitHub</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Step-by-step Tutorial */}
      <section className="mt-12 space-y-6" aria-labelledby="guide-steps-heading">
        <div
          className="animate-hero-enter flex items-baseline justify-between gap-3"
          style={{ animationDelay: "220ms" }}
        >
          <h2
            id="guide-steps-heading"
            className="text-xl font-normal tracking-[-0.015em] leading-[1.25] text-ink"
          >
            Step-by-step setup guide
          </h2>
          <span className="font-mono text-xs text-ink-subtle tabular-nums">
            {project.quickstart.steps.length} steps
          </span>
        </div>

        <ol className="space-y-5">
          {project.quickstart.steps.map((step, idx) => {
            const commands = step.commands[os];
            const isCopied = copiedStep === idx;

            return (
              <li
                key={step.title}
                className="animate-hero-enter surface-elevated rounded-[16px] p-5 sm:p-6"
                style={{ animationDelay: `${280 + idx * 100}ms` }}
              >
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-xs font-semibold text-accent tabular-nums">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-base font-normal tracking-[-0.01em] leading-[1.35] text-ink">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-[1.6] text-ink-muted">
                        {step.description}
                      </p>
                    </div>

                    <div className="surface-inset overflow-hidden rounded-[14px]">
                      <div className="flex items-center justify-between border-b border-divider bg-surface-muted/55 px-3.5 py-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                          <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>{os === "windows" ? "PowerShell / CMD" : "Terminal"}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleCopyStep(idx, commands)}
                          aria-label={`Copy commands for step ${idx + 1}: ${step.title}`}
                          className="inline-flex items-center gap-1 rounded-[6px] py-0.5 pl-1.5 pr-2 font-mono text-xs text-ink-muted transition-colors hover:bg-surface hover:text-ink cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="animate-icon-swap h-3.5 w-3.5 text-accent" strokeWidth={2} aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div
                        className="no-scrollbar space-y-1.5 overflow-x-auto px-3.5 py-3 font-mono text-xs leading-[1.65]"
                      >
                        {commands.map((cmd, cmdIdx) => (
                          <div key={cmdIdx} className="flex items-baseline gap-2.5 whitespace-nowrap">
                            <span className="select-none text-ink-subtle" aria-hidden="true">
                              {promptSymbol}
                            </span>
                            <code>{renderHighlightedCommand(cmd)}</code>
                          </div>
                        ))}
                      </div>
                    </div>

                    {idx === 0 && project.quickstart.requires.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-0.5 text-xs text-ink-subtle">
                        <span className="font-mono text-xs">Official installers:</span>
                        {project.quickstart.requires.map((req) => (
                          <a
                            key={req.label}
                            href={req.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-ink-muted transition-colors hover:text-accent"
                          >
                            <span>{req.label}</span>
                            <span className="font-normal text-ink-subtle">({req.note})</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}

                    {step.tip && (
                      <p className="text-xs leading-[1.6] text-ink-subtle">
                        <span className="font-semibold text-ink-muted">Tip:</span> {step.tip}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </article>
  );
}
