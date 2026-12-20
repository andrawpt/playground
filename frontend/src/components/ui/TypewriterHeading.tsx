import { useEffect, useState } from "react";

interface TypewriterHeadingProps {
  phrases: string[];
  msPerChar?: number;
  deleteMsPerChar?: number;
  pauseMs?: number;
  startDelayMs?: number;
  className?: string;
}

export function TypewriterHeading({
  phrases,
  msPerChar = 65,
  deleteMsPerChar = 34,
  pauseMs = 2200,
  startDelayMs = 250,
  className = "",
}: TypewriterHeadingProps) {
  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(() =>
    reducedMotion ? (phrases[0]?.length ?? 0) : 0
  );
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion || phrases.length === 0) return;

    const current = phrases[phraseIndex] ?? "";
    let timer = 0;

    if (!isDeleting && charCount < current.length) {
      const delay = charCount === 0 && phraseIndex === 0 ? startDelayMs : msPerChar;
      timer = window.setTimeout(() => {
        setCharCount((c) => c + 1);
      }, delay);
    } else if (!isDeleting && charCount >= current.length) {
      if (phrases.length > 1) {
        timer = window.setTimeout(() => {
          setIsDeleting(true);
        }, pauseMs);
      }
    } else if (isDeleting && charCount > 0) {
      timer = window.setTimeout(() => {
        setCharCount((c) => c - 1);
      }, deleteMsPerChar);
    } else if (isDeleting && charCount === 0) {
      timer = window.setTimeout(() => {
        setIsDeleting(false);
        setPhraseIndex((idx) => (idx + 1) % phrases.length);
      }, 360);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [
    reducedMotion,
    phrases,
    phraseIndex,
    charCount,
    isDeleting,
    msPerChar,
    deleteMsPerChar,
    pauseMs,
    startDelayMs,
  ]);

  const activeText = phrases[phraseIndex] ?? "";
  const typed = activeText.slice(0, charCount);

  return (
    <h1
      aria-label={phrases[0]?.replace(/\n/g, " ") ?? ""}
      className={`grid content-start items-start whitespace-pre-line [text-wrap:normal] ${className}`}
    >
      {/* Render all phrases invisibly in the same grid cell so height never shifts at any viewport width */}
      {phrases.map((phrase) => (
        <span
          key={phrase}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 select-none"
        >
          {phrase}
        </span>
      ))}
      <span aria-hidden="true" className="col-start-1 row-start-1 self-start">
        {typed}
        {!reducedMotion && (
          <span className="animate-caret-blink ml-0.5 inline-block h-[0.82em] w-[2px] translate-y-[0.06em] bg-ink align-baseline" />
        )}
      </span>
    </h1>
  );
}
