import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

interface StreamingTextProps {
  text: string;
  animate?: boolean;
  msPerChar?: number;
  onProgress?: () => void;
  onComplete?: () => void;
}

type InlineToken =
  | { kind: "text"; text: string; start: number }
  | { kind: "bold"; text: string; start: number }
  | { kind: "italic"; text: string; start: number }
  | { kind: "strike"; text: string; start: number }
  | { kind: "code"; text: string; start: number }
  | { kind: "br"; text: string; start: number }
  | { kind: "link"; text: string; href: string; isPhone?: boolean; start: number };

type Block =
  | { type: "h"; tokens: InlineToken[] }
  | { type: "p"; tokens: InlineToken[] }
  | { type: "ul"; items: InlineToken[][] }
  | { type: "ol"; items: InlineToken[][] }
  | { type: "hr" }
  | { type: "table"; headers: InlineToken[][]; rows: InlineToken[][][] };

// Matches <br>, markdown links, autolinks (<https://...>, <email>), bold, strikethrough, code, italic, URLs, emails, bare domains, and phone numbers
const INLINE_RE =
  /(<br\s*\/?>|\[[^\]\n]+?\]\((?:https?:\/\/|mailto:|tel:|#)[^\s)]+\)|<(?:https?:\/\/|mailto:)[^\s<>]+>|<[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}>|\*\*[^*\n]+?\*\*|__[^_\n]+?__|~~[^~\n]+?~~|`[^`\n]+?`|https?:\/\/[^\s<>()]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\b(?:github\.com|linkedin\.com|instagram\.com|andrawpt\.com|andrawpt\.site)(?:\/[^\s<>().,;:!?]*)?|\+\d{1,3}[\s-]?\d{2,4}(?:[\s-]?\d{3,4}){2,3}|\*[^*\n]+?\*)/gi;

const TRAILING_PUNCT_RE = /[.,;:!?)]+$/;

function isSafeHref(href: string): boolean {
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("#")
  );
}

function parseInline(line: string, offsetRef: { value: number }): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  const pushToken = (
    token:
      | { kind: "text" | "bold" | "italic" | "strike" | "code"; text: string }
      | { kind: "br"; text: string }
      | { kind: "link"; text: string; href: string; isPhone?: boolean }
  ) => {
    if (token.kind === "br") {
      tokens.push({ ...token, start: offsetRef.value });
      return;
    }
    if (!token.text) return;
    const start = offsetRef.value;
    offsetRef.value += Array.from(token.text).length;
    tokens.push({ ...token, start });
  };

  for (const match of line.matchAll(INLINE_RE)) {
    const raw = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      pushToken({ kind: "text", text: line.slice(lastIndex, index) });
    }

    if (/^<br\s*\/?>$/i.test(raw)) {
      pushToken({ kind: "br", text: "" });
    } else if (raw.startsWith("<") && raw.endsWith(">")) {
      const inner = raw.slice(1, -1);
      if (inner.startsWith("mailto:")) {
        const email = inner.slice(7);
        pushToken({ kind: "link", text: email, href: inner });
      } else if (isSafeHref(inner)) {
        pushToken({ kind: "link", text: inner, href: inner });
      } else if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(inner)) {
        pushToken({ kind: "link", text: inner, href: `mailto:${inner}` });
      } else {
        pushToken({ kind: "text", text: raw });
      }
    } else if (raw.startsWith("[")) {
      const sep = raw.indexOf("](");
      const label = raw.slice(1, sep);
      const href = raw.slice(sep + 2, -1);
      if (isSafeHref(href)) {
        pushToken({ kind: "link", text: label, href, isPhone: href.startsWith("tel:") });
      } else {
        pushToken({ kind: "text", text: label });
      }
    } else if (
      (raw.startsWith("**") && raw.endsWith("**")) ||
      (raw.startsWith("__") && raw.endsWith("__"))
    ) {
      pushToken({ kind: "bold", text: raw.slice(2, -2) });
    } else if (raw.startsWith("~~") && raw.endsWith("~~")) {
      pushToken({ kind: "strike", text: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      pushToken({ kind: "code", text: raw.slice(1, -1) });
    } else if (raw.startsWith("http://") || raw.startsWith("https://")) {
      const trailing = raw.match(TRAILING_PUNCT_RE)?.[0] ?? "";
      const cleanUrl = trailing ? raw.slice(0, -trailing.length) : raw;
      pushToken({ kind: "link", text: cleanUrl, href: cleanUrl });
      if (trailing) pushToken({ kind: "text", text: trailing });
    } else if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(raw)) {
      pushToken({ kind: "link", text: raw, href: `mailto:${raw}` });
    } else if (raw.startsWith("+")) {
      const digits = raw.replace(/[^\d+]/g, "");
      pushToken({ kind: "link", text: raw, href: `tel:${digits}`, isPhone: true });
    } else if (
      /^(?:github\.com|linkedin\.com|instagram\.com|andrawpt\.com|andrawpt\.site)/i.test(raw)
    ) {
      pushToken({ kind: "link", text: raw, href: `https://${raw}` });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      pushToken({ kind: "italic", text: raw.slice(1, -1) });
    } else {
      pushToken({ kind: "text", text: raw });
    }

    lastIndex = index + raw.length;
  }

  if (lastIndex < line.length) {
    pushToken({ kind: "text", text: line.slice(lastIndex) });
  }

  return tokens;
}

const TABLE_SEP_RE = /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?$/;

function splitTableRow(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return cleaned.split("|").map((cell) => cell.trim());
}

function parseMarkdown(text: string): { blocks: Block[]; totalChars: number } {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  const offsetRef = { value: 0 };
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown table (header row + separator row |---|---|)
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      TABLE_SEP_RE.test(lines[i + 1].trim())
    ) {
      const headers = splitTableRow(trimmed).map((cell) =>
        parseInline(cell, offsetRef)
      );
      i += 2;
      const rows: InlineToken[][][] = [];
      while (
        i < lines.length &&
        lines[i].trim().includes("|") &&
        lines[i].trim() !== ""
      ) {
        rows.push(
          splitTableRow(lines[i]).map((cell) => parseInline(cell, offsetRef))
        );
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Horizontal rule (--- / ***)
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Markdown heading (## / ###)
    if (/^#{1,4}\s+/.test(trimmed)) {
      blocks.push({
        type: "h",
        tokens: parseInline(trimmed.replace(/^#{1,4}\s+/, ""), offsetRef),
      });
      i += 1;
      continue;
    }

    // Unordered list (- or * or •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(parseInline(lines[i].trim().replace(/^[-*•]\s+/, ""), offsetRef));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInline(lines[i].trim().replace(/^\d+\.\s+/, ""), offsetRef));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes("|") &&
        i + 1 < lines.length &&
        TABLE_SEP_RE.test(lines[i + 1].trim())
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: "p", tokens: parseInline(paraLines.join(" "), offsetRef) });
  }

  return { blocks, totalChars: offsetRef.value };
}

function wrapToken(token: InlineToken, content: ReactNode, key: string): ReactNode {
  switch (token.kind) {
    case "bold":
      return (
        <strong key={key} className="font-semibold text-ink">
          {content}
        </strong>
      );
    case "italic":
      return (
        <em key={key} className="italic">
          {content}
        </em>
      );
    case "strike":
      return (
        <del key={key} className="line-through text-ink-subtle">
          {content}
        </del>
      );
    case "code":
      return (
        <code
          key={key}
          className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[0.8125rem] text-ink"
        >
          {content}
        </code>
      );
    case "link": {
      const isExternal = token.href.startsWith("http");
      return (
        <a
          key={key}
          href={token.href}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className={`font-medium text-accent underline underline-offset-3 decoration-accent/40 transition-colors hover:decoration-accent break-words ${
            token.isPhone ? "font-mono tabular-nums text-[0.8125rem]" : ""
          }`}
        >
          {content}
        </a>
      );
    }
    default:
      return <span key={key}>{content}</span>;
  }
}

/**
 * Gemini-style per-character fade-in Markdown renderer.
 * Supports headings, bold, italic, inline code, lists, and auto-linked
 * websites, emails, and phone numbers without flashing raw syntax.
 */
export function StreamingText({
  text,
  animate = false,
  msPerChar = 20,
  onProgress,
  onComplete,
}: StreamingTextProps) {
  const { blocks, totalChars } = useMemo(() => parseMarkdown(text), [text]);

  const [visibleCount, setVisibleCount] = useState<number>(() => {
    if (!animate) return totalChars;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return totalChars;
    }
    return 0;
  });

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  useEffect(() => {
    if (!animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onCompleteRef.current?.();
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    let lastCount = 0;

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const target = Math.min(
        totalChars,
        Math.floor((now - startTime) / msPerChar) + 1
      );
      if (target !== lastCount) {
        lastCount = target;
        setVisibleCount(target);
        onProgressRef.current?.();
      }
      if (target < totalChars) {
        rafId = window.requestAnimationFrame(step);
      } else {
        onCompleteRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [animate, totalChars, msPerChar]);

  const isDone = !animate || visibleCount >= totalChars;

  const renderTokens = (tokens: InlineToken[], prefix: string): ReactNode[] => {
    const out: ReactNode[] = [];
    for (let tIdx = 0; tIdx < tokens.length; tIdx += 1) {
      const token = tokens[tIdx];

      if (token.kind === "br") {
        if (isDone || token.start < visibleCount) {
          out.push(<br key={`${prefix}-${tIdx}`} />);
        }
        continue;
      }

      if (isDone) {
        out.push(wrapToken(token, token.text, `${prefix}-${tIdx}`));
        continue;
      }

      if (token.start >= visibleCount) continue;

      const chars = Array.from(token.text);
      const sliceLen = Math.min(chars.length, visibleCount - token.start);
      const renderedChars = chars.slice(0, sliceLen).map((ch, cIdx) => (
        <span key={cIdx} className="ai-char">
          {ch}
        </span>
      ));
      out.push(wrapToken(token, renderedChars, `${prefix}-${tIdx}`));
    }
    return out;
  };

  return (
    <div className="space-y-2.5">
      {blocks.map((block, bIdx) => {
        if (block.type === "hr") {
          return <hr key={bIdx} className="border-divider" />;
        }

        if (block.type === "h") {
          const content = renderTokens(block.tokens, `h${bIdx}`);
          if (content.length === 0) return null;
          return (
            <p key={bIdx} className="pt-1 text-sm font-semibold leading-[1.4] text-ink">
              {content}
            </p>
          );
        }

        if (block.type === "p") {
          const content = renderTokens(block.tokens, `b${bIdx}`);
          if (content.length === 0) return null;
          return (
            <p key={bIdx} className="leading-[1.6]">
              {content}
            </p>
          );
        }

        if (block.type === "table") {
          const headerCells = block.headers.map((cell, cIdx) =>
            renderTokens(cell, `th${bIdx}-${cIdx}`)
          );
          const hasAnyHeader = headerCells.some((c) => c.length > 0);
          if (!hasAnyHeader) return null;

          const bodyRows = block.rows
            .map((row, rIdx) => {
              const cells = row.map((cell, cIdx) =>
                renderTokens(cell, `td${bIdx}-${rIdx}-${cIdx}`)
              );
              if (!cells.some((c) => c.length > 0)) return null;
              return (
                <tr key={rIdx} className="align-top">
                  {cells.map((cellContent, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-xs leading-[1.5] text-ink-muted"
                    >
                      {cellContent}
                    </td>
                  ))}
                </tr>
              );
            })
            .filter(Boolean);

          return (
            <div
              key={bIdx}
              className="overflow-x-auto rounded-[12px] border border-divider bg-canvas/60"
            >
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-divider bg-surface-muted/70">
                    {headerCells.map((cellContent, cIdx) => (
                      <th
                        key={cIdx}
                        className="px-3 py-2 text-xs font-semibold text-ink whitespace-nowrap"
                      >
                        {cellContent}
                      </th>
                    ))}
                  </tr>
                </thead>
                {bodyRows.length > 0 && (
                  <tbody className="divide-y divide-divider">{bodyRows}</tbody>
                )}
              </table>
            </div>
          );
        }

        if (block.type === "ul") {
          const renderedItems = block.items
            .map((item, iIdx) => {
              const content = renderTokens(item, `u${bIdx}-${iIdx}`);
              if (content.length === 0) return null;
              return (
                <li key={iIdx} className="leading-[1.55]">
                  {content}
                </li>
              );
            })
            .filter(Boolean);

          if (renderedItems.length === 0) return null;
          return (
            <ul key={bIdx} className="list-disc space-y-1.5 pl-4 marker:text-ink-subtle">
              {renderedItems}
            </ul>
          );
        }

        const renderedItems = block.items
          .map((item, iIdx) => {
            const content = renderTokens(item, `o${bIdx}-${iIdx}`);
            if (content.length === 0) return null;
            return (
              <li key={iIdx} className="leading-[1.55]">
                {content}
              </li>
            );
          })
          .filter(Boolean);

        if (renderedItems.length === 0) return null;
        return (
          <ol key={bIdx} className="list-decimal space-y-1.5 pl-4 marker:text-ink-subtle">
            {renderedItems}
          </ol>
        );
      })}
    </div>
  );
}
