import { useEffect } from "react";
import Lenis from "lenis";

const HEADER_OFFSET = -64;

let activeLenis: Lenis | null = null;

export function resizeSmoothScroll() {
  activeLenis?.resize();
}

export function scrollToPosition(
  target: number | HTMLElement,
  options?: { immediate?: boolean; offset?: number }
) {
  const immediate = options?.immediate ?? false;
  const offset = options?.offset ?? (typeof target === "number" ? 0 : HEADER_OFFSET);

  if (activeLenis) {
    activeLenis.resize();
    activeLenis.scrollTo(target, {
      immediate,
      force: true,
      offset,
      duration: immediate ? 0 : 1.0,
    });
    return;
  }

  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: immediate ? "instant" : "smooth" });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: Math.max(0, top), behavior: immediate ? "instant" : "smooth" });
  }
}

/**
 * Enables buttery-smooth momentum scrolling via Lenis on fine-pointer desktop
 * devices, respects prefers-reduced-motion, and smoothly scrolls hash links
 * with sticky-header offset compensation.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !isFinePointer) return;

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    activeLenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest("a[href^='#']");
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;

      e.preventDefault();
      lenis.scrollTo(target, {
        offset: href === "#top" ? 0 : HEADER_OFFSET,
        duration: 1.1,
      });
      window.history.pushState(null, "", href);
    };

    let draggingScrollbar = false;

    const handlePointerDown = (e: PointerEvent) => {
      const onVerticalScrollbar = e.clientX >= document.documentElement.clientWidth;
      const onHorizontalScrollbar = e.clientY >= document.documentElement.clientHeight;
      if (onVerticalScrollbar || onHorizontalScrollbar || e.button === 1) {
        draggingScrollbar = onVerticalScrollbar || onHorizontalScrollbar;
        // Cancel any active Lenis momentum so native scrollbar drag/click works immediately
        lenis.stop();
        lenis.start();
      }
    };

    const handlePointerUp = () => {
      if (!draggingScrollbar) return;
      draggingScrollbar = false;
      lenis.resize();
    };

    window.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("pointerup", handlePointerUp, { capture: true });
    document.addEventListener("click", handleAnchorClick);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      window.removeEventListener("pointerup", handlePointerUp, { capture: true });
      document.removeEventListener("click", handleAnchorClick);
      window.cancelAnimationFrame(rafId);
      if (activeLenis === lenis) {
        activeLenis = null;
      }
      lenis.destroy();
    };
  }, []);
}
