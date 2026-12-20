import type { PointerEvent } from "react";

const rectCache = new WeakMap<HTMLElement, { rect: DOMRect; ts: number }>();
const rafCache = new WeakMap<HTMLElement, number>();

/** rAF-throttled pointer spotlight tracker (zero layout thrashing). */
export function trackCardSpotlight(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const x = e.clientX;
  const y = e.clientY;

  const prev = rafCache.get(el);
  if (prev) window.cancelAnimationFrame(prev);

  const id = window.requestAnimationFrame(() => {
    const now = performance.now();
    let cached = rectCache.get(el);
    if (!cached || now - cached.ts > 300) {
      cached = { rect: el.getBoundingClientRect(), ts: now };
      rectCache.set(el, cached);
    }
    el.style.setProperty("--mx", `${x - cached.rect.left}px`);
    el.style.setProperty("--my", `${y - cached.rect.top}px`);
    rafCache.delete(el);
  });

  rafCache.set(el, id);
}

export function resetCardSpotlight(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const prev = rafCache.get(el);
  if (prev) {
    window.cancelAnimationFrame(prev);
    rafCache.delete(el);
  }
  rectCache.delete(el);
}
