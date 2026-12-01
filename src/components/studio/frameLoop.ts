/**
 * requestAnimationFrame loop that only runs while its element is on screen and
 * the tab is visible, so off-screen WebGL scenes stop costing GPU time.
 * The callback receives `dt` (seconds, clamped) for frame-rate-independent easing.
 */
export function runWhileVisible(
  target: Element,
  frame: (dt: number, now: number) => void,
  { margin = '200px 0px', isPaused }: { margin?: string; isPaused?: () => boolean } = {},
) {
  let onScreen = true;
  let raf = 0;
  let last = 0;

  const tick = (now: number) => {
    raf = 0;
    if (!onScreen || document.hidden) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!isPaused?.()) frame(dt, now);
    raf = requestAnimationFrame(tick);
  };
  const resume = () => { if (!raf && onScreen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; resume(); }, { rootMargin: margin })
    : null;
  io?.observe(target);
  document.addEventListener('visibilitychange', resume);
  resume();

  return () => {
    io?.disconnect();
    document.removeEventListener('visibilitychange', resume);
    if (raf) cancelAnimationFrame(raf);
  };
}

/** Per-frame easing factor that feels the same at 60, 120 or 144 Hz. */
export const ease = (perFrameAt60: number, dt: number) => 1 - Math.pow(1 - perFrameAt60, dt * 60);
