import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Lenis from "lenis";
import { ArrowUp, ArrowUpRight, Check, Copy, RotateCcw, Square, Terminal } from "lucide-react";
import { INITIAL_MESSAGE, type ChatMessage } from "../data/assistant";
import { requestChatReply } from "../lib/chat-api";
import { StreamingText } from "./StreamingText";

interface AssistantChatProps {
  onInference?: (latencyMs: number) => void;
  externalPrompt?: { id: number; text: string } | null;
}

export function AssistantChat({ onInference, externalPrompt }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const threadContentRef = useRef<HTMLDivElement>(null);
  const chatLenisRef = useRef<Lenis | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef(messages);
  const lastExternalIdRef = useRef<number | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const handleThreadScroll = useCallback(() => {
    const el = threadRef.current;
    if (!el) return;
    const currentTop = el.scrollTop;
    const scrollingDown = currentTop > lastScrollTopRef.current;
    lastScrollTopRef.current = currentTop;

    const distanceFromBottom = el.scrollHeight - currentTop - el.clientHeight;
    if (distanceFromBottom > 32) {
      shouldAutoScrollRef.current = false;
    } else if (scrollingDown && distanceFromBottom <= 16) {
      shouldAutoScrollRef.current = true;
    }
  }, []);

  useEffect(() => {
    const wrapper = threadRef.current;
    const content = threadContentRef.current;
    if (!wrapper || !content) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !isFinePointer) return;

    const lenis = new Lenis({
      wrapper,
      content,
      eventsTarget: wrapper,
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      overscroll: false,
    });

    chatLenisRef.current = lenis;

    lenis.on("virtual-scroll", ({ deltaY }) => {
      if (deltaY < 0) {
        shouldAutoScrollRef.current = false;
      } else if (deltaY > 0) {
        const distanceFromBottom = wrapper.scrollHeight - wrapper.scrollTop - wrapper.clientHeight;
        if (distanceFromBottom <= 32) {
          shouldAutoScrollRef.current = true;
        }
      }
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (chatLenisRef.current === lenis) {
        chatLenisRef.current = null;
      }
      lenis.destroy();
    };
  }, []);

  const scrollToBottom = useCallback((options?: { force?: boolean; immediate?: boolean }) => {
    const el = threadRef.current;
    if (!el) return;
    if (!options?.force && !shouldAutoScrollRef.current) return;

    const lenis = chatLenisRef.current;
    if (lenis) {
      lenis.resize();
      if (options?.immediate) {
        lenis.scrollTo(lenis.limit, { immediate: true, force: true });
      } else {
        lenis.scrollTo(lenis.limit, { duration: 0.45, force: true });
      }
      return;
    }

    el.scrollTo({
      top: el.scrollHeight,
      behavior: options?.immediate ? "instant" : "smooth",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking, errorMessage, scrollToBottom]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
      };

      const nextMessages = [...messagesRef.current, userMsg];
      shouldAutoScrollRef.current = true;
      setMessages(nextMessages);
      setInput("");
      setErrorMessage(null);
      setStreamingId(null);
      setIsThinking(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const reply = await requestChatReply(nextMessages, controller.signal);
        const aiId = `a-${Date.now()}`;
        const aiMsg: ChatMessage = {
          id: aiId,
          role: "assistant",
          content: reply.content,
          source: reply.source,
          latencyMs: reply.latency_ms,
          animate: true,
        };
        setStreamingId(aiId);
        setMessages((prev) => [...prev, aiMsg]);
        if (typeof reply.latency_ms === "number") {
          onInference?.(reply.latency_ms);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const message =
          err instanceof Error ? err.message : "Unable to reach AI backend.";
        setErrorMessage(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsThinking(false);
        }
      }
    },
    [onInference]
  );

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalPrompt.id;
    void sendMessage(externalPrompt.text);
  }, [externalPrompt, sendMessage]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isThinking || streamingId) return;
    void sendMessage(input);
  };

  const handleStop = () => {
    if (isThinking) {
      abortRef.current?.abort();
      setIsThinking(false);
    }
    if (streamingId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === streamingId ? { ...m, animate: false } : m))
      );
      setStreamingId(null);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setIsThinking(false);
    setStreamingId(null);
    setErrorMessage(null);
    setMessages([INITIAL_MESSAGE]);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const hasConversation = messages.length > 1;
  const isBusy = isThinking || streamingId !== null;

  return (
    <div
      className={`surface-elevated flex flex-col overflow-hidden rounded-[16px] text-ink transition-colors duration-300 ${
        isThinking ? "chat-bubble-thinking" : ""
      }`}
    >
      {/* macOS Terminal Window Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-divider bg-surface-muted/70 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-canvas px-2.5 py-1 font-mono text-xs font-medium text-ink">
            <Terminal className="h-3 w-3 text-[#b8502e] dark:text-[#e89572]" strokeWidth={1.75} aria-hidden="true" />
            <span>assistant.sh</span>
          </span>
        </div>

        <span className="font-mono text-xs text-ink-subtle">
          POST /api/chat
        </span>
      </div>

      {/* Scrollable Terminal Chat Thread */}
      <div
        ref={threadRef}
        onScroll={handleThreadScroll}
        data-lenis-prevent
        role="log"
        aria-live="polite"
        aria-label="Conversation with Andra's portfolio assistant"
        className="no-scrollbar h-[312px] overflow-y-auto overscroll-contain bg-canvas/70 px-4 py-4 sm:h-[332px] sm:px-5"
      >
        <div ref={threadContentRef} className="flex flex-col gap-3.5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isExternal = msg.source?.href?.startsWith("http");
          const isCopied = copiedId === msg.id;

          if (isUser) {
            return (
              <div
                key={msg.id}
                className="animate-msg-enter flex flex-col items-end"
              >
                <div className="max-w-[82%] rounded-[14px] rounded-br-[4px] bg-accent px-4 py-2.5 text-sm font-medium leading-[1.55] text-on-accent whitespace-pre-line">
                  {msg.content}
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex flex-col items-start ${msg.id !== "welcome" ? "animate-msg-enter" : ""}`}
            >
              <div className="w-fit max-w-[90%] rounded-[14px] rounded-bl-[4px] border border-divider bg-surface px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#2b7252] dark:text-[#7ac49a]">
                      assistant
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {msg.source && (
                      <a
                        href={msg.source.href}
                        target={isExternal ? "_blank" : undefined}
                        rel={isExternal ? "noopener noreferrer" : undefined}
                        className="inline-flex items-center gap-1 rounded-[8px] py-0.5 pl-2 pr-1.5 font-mono text-xs font-medium text-[#2c5aa0] dark:text-[#82b1ee] transition-colors hover:bg-surface-muted"
                      >
                        <span>{msg.source.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    )}

                    {msg.id !== "welcome" && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        aria-label="Copy response"
                        title="Copy response"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="animate-icon-swap h-3.5 w-3.5 text-[#2b7252] dark:text-[#7ac49a]" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-sm text-ink-muted">
                  <StreamingText
                    text={msg.content}
                    animate={msg.animate}
                    onProgress={() => scrollToBottom({ immediate: true })}
                    onComplete={() =>
                      setStreamingId((prev) => (prev === msg.id ? null : prev))
                    }
                  />
                </div>
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="animate-msg-enter flex flex-col items-start" role="status" aria-label="Generating response">
            <div className="w-full max-w-[78%] rounded-[14px] rounded-bl-[4px] border border-divider bg-surface px-4 py-3">
              <span className="font-mono text-xs font-medium text-[#b8502e] dark:text-[#e89572]">
                assistant · thinking
              </span>
              <div className="mt-2.5 space-y-2">
                <div className="skeleton-line h-3.5 w-11/12 rounded-md" />
                <div className="skeleton-line h-3.5 w-3/4 rounded-md" />
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="flex flex-col items-start">
            <div className="max-w-[90%] rounded-[14px] rounded-bl-[4px] border border-divider bg-surface px-4 py-3">
              <span className="font-mono text-xs font-medium text-[#b8502e] dark:text-[#e89572]">
                stderr · connection error
              </span>
              <p className="mt-1 text-xs leading-[1.55] text-ink-muted">
                {errorMessage}. Make sure the FastAPI backend is running on port 8000 with a valid <code className="font-mono">GROQ_API_KEY</code>.
              </p>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Terminal Prompt Input */}
      <div className="border-t border-divider bg-surface-muted/50 p-2.5">
        <form
          onSubmit={handleSubmit}
          className="composer-field flex items-center gap-2 rounded-[12px] py-1 pl-3 pr-1"
        >
          <span className="select-none font-mono text-xs font-medium text-[#b8502e] dark:text-[#e89572]" aria-hidden="true">
            $
          </span>
          <label htmlFor="ai-chat-input" className="sr-only">
            Ask a question about Andra
          </label>
          <input
            id="ai-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about AIssistant, stack, or ITS…"
            autoComplete="off"
            className="min-h-[38px] flex-1 bg-transparent font-mono text-base text-ink placeholder:text-ink-subtle focus:outline-none sm:text-xs"
          />
          {hasConversation && !isBusy && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Clear conversation"
              title="Clear conversation"
              className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          {isBusy ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Stop generating"
              title="Stop generating"
              className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-ink text-canvas hover:opacity-90 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-accent text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
