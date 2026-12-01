/**
 * Inertial smooth scrolling (Lenis) for the page and for nested scrollers
 * such as the case-study dialog.
 *
 * - Wheel/trackpad input is smoothed; touch keeps native momentum scrolling.
 * - `prefers-reduced-motion` is honoured by Lenis (scroll tracks input 1:1).
 * - Nested scrollable elements (textareas, menus) scroll natively.
 * - Elements marked `data-lenis-prevent` (the case-study dialog) are ignored by
 *   the page instance; they get their own instance via `createScrollerSmoothScroll`.
 */
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const SHARED = { lerp: 0.11, smoothWheel: true, wheelMultiplier: 1, allowNestedScroll: true } as const;

let page: Lenis | null = null;

export const getPageSmoothScroll = () => page;

/** Smooth in-page `#id` links (Lenis' own anchor option can't parse `#case/...` hashes). */
function onAnchorClick(event: MouseEvent) {
  if (!page || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
  const id = link?.getAttribute('href')?.slice(1);
  if (!id || id.includes('/')) return;
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  // Lenis already honours the CSS scroll-padding-top / scroll-margin-top,
  // so this lands exactly where the native anchor jump did.
  page.scrollTo(target);
  history.replaceState(null, '', `#${id}`);
}

export function startPageSmoothScroll() {
  if (page || typeof window === 'undefined') return page;
  page = new Lenis({ ...SHARED, autoRaf: true, stopInertiaOnNavigate: true });
  document.addEventListener('click', onAnchorClick);
  return page;
}

export function stopPageSmoothScroll() {
  document.removeEventListener('click', onAnchorClick);
  page?.destroy();
  page = null;
}

/** Smooth scrolling inside an element that scrolls on its own (e.g. a dialog). */
export function createScrollerSmoothScroll(el: HTMLElement) {
  return new Lenis({ ...SHARED, wrapper: el, content: el, autoRaf: true });
}
