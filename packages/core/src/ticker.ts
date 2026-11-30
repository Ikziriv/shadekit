/** Shared rAF loop: one callback set for all instances on the page. */
type TickFn = (time: number, dt: number) => void;

const callbacks = new Set<TickFn>();
let raf = 0;
let last = -1;

function loop(now: number) {
  raf = 0;
  const time = now * 0.001;
  const dt = last < 0 ? 0 : Math.min((now - last) * 0.001, 0.1);
  last = now;
  for (const fn of callbacks) fn(time, dt);
  if (callbacks.size) raf = requestAnimationFrame(loop);
}

export function addTicker(fn: TickFn): void {
  callbacks.add(fn);
  if (!raf) {
    last = -1;
    raf = requestAnimationFrame(loop);
  }
}

export function removeTicker(fn: TickFn): void {
  callbacks.delete(fn);
  if (!callbacks.size && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}
