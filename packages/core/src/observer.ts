/** One IntersectionObserver for all shader canvases. */
let io: IntersectionObserver | null = null;
const handlers = new Map<Element, (visible: boolean) => void>();

function ensure(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) handlers.get(e.target)?.(e.isIntersecting);
    },
    // Pre-warm 25% beyond the viewport so shaders start before they scroll in.
    { rootMargin: '25%' },
  );
  return io;
}

export function observeVisibility(el: Element, cb: (visible: boolean) => void): void {
  const observer = ensure();
  if (!observer) {
    cb(true);
    return;
  }
  handlers.set(el, cb);
  observer.observe(el);
}

export function unobserveVisibility(el: Element): void {
  handlers.delete(el);
  io?.unobserve(el);
}
