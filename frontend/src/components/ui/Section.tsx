import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface SectionProps {
  id: string;
  headingId: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}

export function Section({
  id,
  headingId,
  title,
  description,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-16 border-t border-divider py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <div className="max-w-[60ch]">
            <h2
              id={headingId}
              className="text-[clamp(1.5rem,2.5vw,1.95rem)] font-normal tracking-[-0.015em] leading-[1.24] text-ink"
            >
              {title}
            </h2>
            <p className="mt-3 text-base leading-[1.6] text-ink-muted">
              {description}
            </p>
          </div>
        </Reveal>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
