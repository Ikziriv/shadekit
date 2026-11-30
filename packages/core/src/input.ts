/**
 * Shared window scroll state — one capture-phase listener for every
 * instance (scroll doesn't bubble, but it does capture, so this also
 * sees nested scroll containers, not just the window).
 */
let scrollX = 0;
let scrollY = 0;
/** Bumps on every captured scroll — lets callers refresh stale geometry. */
let scrollTick = 0;
let refs = 0;
let listening = false;

function onScroll(): void {
  scrollX = globalThis.scrollX ?? 0;
  scrollY = globalThis.scrollY ?? 0;
  scrollTick++;
}

export function acquireScroll(): void {
  if (typeof addEventListener === 'undefined') return;
  if (!listening) {
    scrollX = globalThis.scrollX ?? 0;
    scrollY = globalThis.scrollY ?? 0;
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    listening = true;
  }
  refs++;
}

export function releaseScroll(): void {
  refs = Math.max(0, refs - 1);
  if (refs > 0 || !listening || typeof removeEventListener === 'undefined') return;
  removeEventListener('scroll', onScroll, { capture: true });
  listening = false;
}

export function getScrollX(): number {
  return scrollX;
}

export function getScrollTick(): number {
  return scrollTick;
}

export function getScrollY(): number {
  return scrollY;
}
