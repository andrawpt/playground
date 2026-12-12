import { useState } from "react";
import { AlertCircle, ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import { CONTACT_INFO } from "../data/portfolio";
import { Reveal } from "./ui/Reveal";

type CopyState = "idle" | "copied" | "error";

const SOCIAL_LINKS = [
  { label: "GitHub", handle: "@andrawpt", href: CONTACT_INFO.github },
  { label: "LinkedIn", handle: "in/andrawpt", href: CONTACT_INFO.linkedin },
  { label: "Instagram", handle: "@andrawpz", href: CONTACT_INFO.instagram },
  { label: "Main Site", handle: "andrawpt.com", href: CONTACT_INFO.website },
];

export function ContactSection() {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_INFO.email);
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 2600);
    } catch {
      setCopyState("error");
      setTimeout(() => setCopyState("idle"), 3000);
    }
  };

  return (
    <footer
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-16 border-t border-[#3d3d3a] bg-[#141413] pt-20 pb-12 text-[#faf9f5] sm:pt-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-7">
              <h2
                id="contact-heading"
                className="text-[clamp(1.5rem,2.5vw,1.95rem)] font-normal leading-[1.24] tracking-[-0.015em] text-[#faf9f5]"
              >
                Looking for my full profile &amp; background?
              </h2>
              <p className="max-w-[60ch] text-base leading-[1.6] text-[#b0aea5]">
                Visit{" "}
                <a
                  href={CONTACT_INFO.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm font-medium text-[#faf9f5] underline underline-offset-4 hover:opacity-80"
                >
                  andrawpt.com
                </a>{" "}
                for my complete portfolio, experience timeline, and certifications — or reach out directly below.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[#faf9f5] py-2 pl-4 pr-5 text-sm font-medium text-[#141413] hover:opacity-90"
                >
                  <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Send an email</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#3d3d3a] bg-[#262624] py-2 pl-3.5 pr-4 font-mono text-xs font-medium text-[#faf9f5] hover:bg-[#30302e] cursor-pointer"
                >
                  {copyState === "copied" ? (
                    <>
                      <Check key="check" className="animate-icon-swap h-3.5 w-3.5 text-[#faf9f5]" strokeWidth={2} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : copyState === "error" ? (
                    <>
                      <AlertCircle key="err" className="animate-icon-swap h-3.5 w-3.5 text-[#b0aea5]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Copy unavailable</span>
                    </>
                  ) : (
                    <>
                      <Copy key="copy" className="animate-icon-swap h-3.5 w-3.5 text-[#b0aea5]" strokeWidth={1.75} aria-hidden="true" />
                      <span>{CONTACT_INFO.email}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Anthropic hairline-ruled footer rows (no boxed card) */}
            <div className="lg:col-span-5">
              <ul className="divide-y divide-[#3d3d3a] border-y border-[#3d3d3a]">
                {SOCIAL_LINKS.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-[52px] items-center justify-between py-3 text-sm transition-colors duration-200 hover:text-[#faf9f5]"
                    >
                      <span className="font-medium text-[#faf9f5]">{item.label}</span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#87867f] transition-colors group-hover:text-[#faf9f5]">
                        <span>{item.handle}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="mt-16 flex flex-col items-start justify-between gap-2 border-t border-[#3d3d3a] pt-6 font-mono text-xs uppercase tracking-[0.05em] text-[#87867f] sm:flex-row sm:items-center">
          <span>Kadek Andra Wikanjaya Putra — Surabaya, Indonesia</span>
          <span className="tabular-nums">© 2026 andrawpt</span>
        </div>
      </div>

      {/* Interactive Toast Feedback */}
      <div className="pointer-events-none fixed right-5 bottom-5 z-50" role="status" aria-live="polite">
        {copyState !== "idle" && (
          <div className="animate-toast-enter inline-flex items-center gap-2 rounded-[10px] border border-[#3d3d3a] bg-[#262624] px-4 py-2.5 text-xs font-medium text-[#faf9f5]">
            {copyState === "copied" ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#faf9f5]" strokeWidth={2} aria-hidden="true" />
                <span>Email copied to clipboard</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-[#b0aea5]" strokeWidth={1.75} aria-hidden="true" />
                <span>Clipboard unavailable — use Send an email</span>
              </>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
