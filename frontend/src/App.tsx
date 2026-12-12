import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check } from "lucide-react";
import { useTheme } from "./hooks/use-theme";
import {
  resizeSmoothScroll,
  scrollToPosition,
  useSmoothScroll,
} from "./hooks/use-smooth-scroll";
import { fetchHealth, type HealthResponse } from "./lib/chat-api";
import { CONTACT_INFO, REPO_PROJECTS, type RepoProject, type TerminalOS } from "./data/portfolio";
import { Navbar } from "./components/Navbar";
import { AssistantChat } from "./components/AssistantChat";
import { PlaygroundDemosSection } from "./components/PlaygroundDemosSection";
import { ProjectsSection } from "./components/ProjectsSection";
import { TechStackSection } from "./components/TechStackSection";
import { ContactSection } from "./components/ContactSection";
import { CommandPalette } from "./components/CommandPalette";
import { RepoGuidePage } from "./components/RepoGuidePage";
import { TypewriterHeading } from "./components/ui/TypewriterHeading";

function detectDefaultOS(): TerminalOS {
  if (typeof navigator === "undefined") return "unix";
  return /win/i.test(navigator.userAgent) ? "windows" : "unix";
}

function getGuideIdFromHash(): RepoProject["id"] | null {
  if (typeof window === "undefined") return null;
  const match = /^#guide\/([a-z0-9-]+)$/i.exec(window.location.hash);
  if (!match) return null;
  const found = REPO_PROJECTS.find((p) => p.id === match[1].toLowerCase());
  return found ? found.id : null;
}

export function App() {
  const { isDark, toggleTheme } = useTheme();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthChecked, setHealthChecked] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<{ id: number; text: string } | null>(null);
  const [telemetry, setTelemetry] = useState({ count: 0, totalMs: 0, lastMs: 0 });
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [activeGuideId, setActiveGuideId] = useState<RepoProject["id"] | null>(getGuideIdFromHash);
  const [terminalOs] = useState<TerminalOS>(detectDefaultOS);

  useSmoothScroll();

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((res) => setHealth(res))
      .catch(() => setHealth(null))
      .finally(() => setHealthChecked(true));
    return () => controller.abort();
  }, []);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sync browser back/forward with #guide/<id> hash
  useEffect(() => {
    const syncFromLocation = () => {
      setActiveGuideId(getGuideIdFromHash());
    };
    window.addEventListener("hashchange", syncFromLocation);
    window.addEventListener("popstate", syncFromLocation);
    return () => {
      window.removeEventListener("hashchange", syncFromLocation);
      window.removeEventListener("popstate", syncFromLocation);
    };
  }, []);

  // Recalculate Lenis bounds & reset scroll to top whenever opening/switching a guide
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      resizeSmoothScroll();
      if (activeGuideId) {
        scrollToPosition(0, { immediate: true });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeGuideId]);

  const openGuide = useCallback((project: RepoProject) => {
    setActiveGuideId(project.id);
    window.history.pushState(null, "", `#guide/${project.id}`);
    scrollToPosition(0, { immediate: true });
  }, []);

  const exitGuideToSection = useCallback((sectionId: string) => {
    setActiveGuideId(null);
    const nextHash = sectionId === "top" ? "" : `#${sectionId}`;
    window.history.pushState(null, "", `${window.location.pathname}${nextHash}`);
    window.requestAnimationFrame(() => {
      resizeSmoothScroll();
      if (sectionId === "top") {
        scrollToPosition(0, { immediate: true });
      } else {
        const el = document.getElementById(sectionId);
        if (el) {
          scrollToPosition(el, { immediate: true });
        }
      }
    });
  }, []);

  const handleInference = useCallback((latencyMs: number) => {
    setTelemetry((prev) => ({
      count: prev.count + 1,
      totalMs: prev.totalMs + latencyMs,
      lastMs: latencyMs,
    }));
  }, []);

  const handleAskAI = useCallback((prompt: string) => {
    if (activeGuideId) {
      setActiveGuideId(null);
      window.history.pushState(null, "", window.location.pathname);
    }
    window.requestAnimationFrame(() => {
      scrollToPosition(0, { immediate: false });
    });
    setQueuedPrompt({ id: Date.now(), text: prompt });
  }, [activeGuideId]);

  const activeGuideProject = activeGuideId
    ? REPO_PROJECTS.find((p) => p.id === activeGuideId) ?? null
    : null;

  const handleCopyEmailFromPalette = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_INFO.email);
      setGlobalToast("Email copied to clipboard");
      setTimeout(() => setGlobalToast(null), 2400);
    } catch {
      setGlobalToast("Clipboard unavailable");
      setTimeout(() => setGlobalToast(null), 2400);
    }
  }, []);

  const isBackendReady = Boolean(health?.status === "ok" && health?.configured);
  const avgMs = telemetry.count > 0 ? Math.round(telemetry.totalMs / telemetry.count) : null;

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-[8px] focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent"
      >
        Skip to content
      </a>

      <div
        aria-hidden="true"
        className="canvas-grid pointer-events-none fixed inset-0 z-0"
      />

      <div className="relative z-10">
        <Navbar
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          inGuideView={Boolean(activeGuideProject)}
          onNavigateToSection={exitGuideToSection}
        />

        <main id="main-content">
          {activeGuideProject ? (
            <RepoGuidePage
              key={activeGuideProject.id}
              project={activeGuideProject}
              os={terminalOs}
            />
          ) : (
            <>
              <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-5 py-16 sm:px-8 sm:py-20">
            <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
              <div className="animate-hero-enter space-y-6 lg:col-span-6">
                <TypewriterHeading
                  phrases={[
                    "Welcome to My\nLive AI Sandboxes.",
                    "FastAPI, RAG &\nLive LLM Tools.",
                    "Built with FastAPI,\nReact & Groq.",
                  ]}
                  className="text-[clamp(1.875rem,3.4vw,2.625rem)] font-normal leading-[1.18] tracking-[-0.015em] text-ink"
                />

                <p className="max-w-[60ch] text-base leading-[1.6] text-ink-muted">
                  Powered by FastAPI and Groq for fast inference. Test out my workflows for schema-enforced CV screening, document RAG, and real-time assistant chat.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#demos"
                    className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-accent py-2 pl-5 pr-4 text-sm font-medium text-on-accent hover:opacity-90"
                  >
                    <span>Try live demos</span>
                    <ArrowDownRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </a>

                  <a
                    href="https://andrawpt.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-divider bg-surface-muted py-2 pl-5 pr-4 text-sm font-medium text-ink hover:opacity-85"
                  >
                    <span>Main portfolio</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>

                {/* Live backend & session inference telemetry strip */}
                <dl className="grid grid-cols-3 gap-4 border-t border-divider pt-6 text-xs">
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-[0.05em] text-ink-subtle">API Status</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-mono font-medium text-ink">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          isBackendReady ? "bg-accent" : "bg-ink-subtle"
                        }`}
                      />
                      <span>
                        {!healthChecked
                          ? "Checking…"
                          : isBackendReady
                            ? "Online"
                            : "Offline"}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-[0.05em] text-ink-subtle">Model</dt>
                    <dd className="mt-1 truncate font-mono font-medium text-ink">
                      {health?.model ?? "gpt-oss-120b"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-[0.05em] text-ink-subtle">
                      {telemetry.count > 0 ? "Avg Latency" : "Shortcut"}
                    </dt>
                    <dd className="mt-1 font-mono font-medium tabular-nums text-ink">
                      {avgMs !== null
                        ? `${avgMs} ms (${telemetry.count})`
                        : "⌘K Palette"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="animate-hero-enter-delay relative lg:col-span-6">
                {/* Subtle studio spotlight behind speech-bubble chat */}
                <div
                  aria-hidden="true"
                  className="hero-spotlight pointer-events-none absolute -inset-10 -z-10 rounded-full"
                />
                <AssistantChat
                  onInference={handleInference}
                  externalPrompt={queuedPrompt}
                />
              </div>
            </div>
          </section>

              <PlaygroundDemosSection onInference={handleInference} />
              <ProjectsSection onOpenGuide={openGuide} />
              <TechStackSection />
            </>
          )}
        </main>

        <ContactSection />
      </div>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onAskAI={handleAskAI}
        onCopyEmail={() => void handleCopyEmailFromPalette()}
      />

      {globalToast && (
        <div className="pointer-events-none fixed right-5 bottom-5 z-50" role="status" aria-live="polite">
          <div className="surface-elevated animate-toast-enter inline-flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-xs font-medium text-ink">
            <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} aria-hidden="true" />
            <span>{globalToast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
