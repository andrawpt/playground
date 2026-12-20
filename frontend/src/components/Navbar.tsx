import { useEffect, useRef, useState } from "react";
import { Command, Menu, Moon, Sun, X } from "lucide-react";

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  inGuideView?: boolean;
  onNavigateToSection?: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: "demos", label: "Try It", href: "#demos" },
  { id: "projects", label: "Repositories", href: "#projects" },
  { id: "stack", label: "Stack", href: "#stack" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export function Navbar({
  isDark,
  onToggleTheme,
  onOpenCommandPalette,
  inGuideView = false,
  onNavigateToSection,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const [scrollProgress, setScrollProgress] = useState(0);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // Determinate scroll progress bar (rAF-throttled)
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(1, window.scrollY / maxScroll) : 0);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [inGuideView]);

  // Track active section in viewport
  useEffect(() => {
    if (inGuideView) return;
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [inGuideView]);

  return (
    <header className="header-glass sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <a
          href="#top"
          onClick={(e) => {
            if (inGuideView && onNavigateToSection) {
              e.preventDefault();
              onNavigateToSection("top");
            }
          }}
          className="text-base font-bold tracking-[-0.02em] text-ink transition-opacity hover:opacity-75"
        >
          andrawpt<span className="font-mono font-medium text-ink-subtle">.site</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = inGuideView ? link.id === "projects" : activeSection === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  if (inGuideView && onNavigateToSection) {
                    e.preventDefault();
                    onNavigateToSection(link.id);
                  }
                }}
                aria-current={isActive ? "location" : undefined}
                className={`text-trim inline-flex h-8 items-center whitespace-nowrap rounded-full border px-3.5 text-[0.8125rem] transition-colors duration-200 ${
                  isActive
                    ? "border-divider bg-surface-muted font-medium text-ink"
                    : "border-divider bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette (Command + K)"
            className="surface-elevated btn-press hidden h-8 items-center gap-1.5 rounded-[8px] px-2.5 font-mono text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink sm:inline-flex cursor-pointer"
          >
            <Command className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>K</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            className="surface-elevated btn-press inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
          >
            {isDark ? (
              <Sun key="sun" className="animate-icon-swap h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon key="moon" className="animate-icon-swap h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="surface-elevated btn-press inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink md:hidden cursor-pointer"
          >
            {menuOpen ? (
              <X key="close" className="animate-icon-swap h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu key="menu" className="animate-icon-swap h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Thin reading progress bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
      >
        <div
          className="h-full w-full origin-left bg-accent transition-transform duration-150"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="animate-menu-enter border-t border-divider bg-surface px-5 py-3 md:hidden overscroll-contain"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => {
                    setMenuOpen(false);
                    if (inGuideView && onNavigateToSection) {
                      e.preventDefault();
                      onNavigateToSection(link.id);
                    }
                  }}
                  className="flex min-h-[44px] items-center rounded-[12px] px-3 text-base font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
