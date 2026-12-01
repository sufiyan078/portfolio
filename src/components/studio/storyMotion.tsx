/**
 * Storytelling motion kit for the case-study pages.
 *
 * Dependency-free takes on familiar React Bits / Kokonut-style patterns:
 * split & blur text, scroll-scrubbed reading, count-up numbers, decrypted
 * words, staged reveals, spotlight cards and a scroll-drawn timeline.
 *
 * The case study scrolls inside its own dialog element, so everything here
 * observes that element (the "story root") rather than the window. Scroll-
 * linked effects write a single CSS variable per element per frame; CSS does
 * the rest. Everything resolves to its final state under reduced motion.
 */
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type ElementType, type ReactNode,
} from 'react';

type ScrollListener = () => void;
type StoryRoot = { el: HTMLElement | null; subscribe: (fn: ScrollListener) => () => void };

const StoryRootContext = createContext<StoryRoot>({ el: null, subscribe: () => () => {} });

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Provides the scrolling element and a single rAF-batched scroll bus. */
export function StoryRootProvider({ el, children }: { el: HTMLElement | null; children: ReactNode }) {
  const listeners = useRef(new Set<ScrollListener>());
  const [value] = useState<StoryRoot>(() => ({
    el: null,
    subscribe: (fn) => { listeners.current.add(fn); return () => { listeners.current.delete(fn); }; },
  }));
  value.el = el;

  useEffect(() => {
    if (!el) return;
    let frame = 0;
    const run = () => { frame = 0; listeners.current.forEach(fn => fn()); };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(run); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [el]);

  return <StoryRootContext.Provider value={value}>{children}</StoryRootContext.Provider>;
}

export const useStoryRoot = () => useContext(StoryRootContext);

/** True once the element has entered the story viewport (or immediately under reduced motion). */
export function useInView<T extends HTMLElement>(options: { once?: boolean; threshold?: number; margin?: string } = {}) {
  const { once = true, threshold = 0.18, margin = '0px 0px -8% 0px' } = options;
  const ref = useRef<T>(null);
  const { el: root } = useStoryRoot();
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) { setInView(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); if (once) io.disconnect(); }
      else if (!once) setInView(false);
    }, { root, threshold, rootMargin: margin });
    io.observe(node);
    return () => io.disconnect();
  }, [root, once, threshold, margin]);

  return [ref, inView] as const;
}

/**
 * Writes `--p` (0→1) on the element as it travels through the story viewport.
 * `start`/`end` are the fractions of viewport height where the element's top
 * edge begins and finishes the effect.
 */
export function useScrollProgress<T extends HTMLElement>(
  start = 0.9, end = 0.3, onChange?: (p: number) => void,
  /** Begin at the element's position on load when it's already on screen, so the
      effect starts at 0 (and plays in full) on short and tall screens alike. */
  { fromInitial = false }: { fromInitial?: boolean } = {},
) {
  const ref = useRef<T>(null);
  const { el: root, subscribe } = useStoryRoot();
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    const node = ref.current;
    if (!node || !root) return;
    if (prefersReducedMotion()) { node.style.setProperty('--p', '1'); cb.current?.(1); return; }
    let last = -1;
    const update = () => {
      const vh = root.clientHeight;
      const top = node.getBoundingClientRect().top - root.getBoundingClientRect().top;
      // Scroll positions where the effect starts and ends. With `fromInitial`, an
      // element already on screen at the top of the page starts at scroll 0.
      const docTop = top + root.scrollTop;
      const startAt = fromInitial ? Math.max(0, docTop - vh * start) : docTop - vh * start;
      const endAt = docTop - vh * end;
      const raw = (root.scrollTop - startAt) / Math.max(1, endAt - startAt);
      const p = Math.min(1, Math.max(0, raw));
      if (Math.abs(p - last) < 0.002) return;
      last = p;
      node.style.setProperty('--p', p.toFixed(3));
      cb.current?.(p);
    };
    update();
    return subscribe(update);
  }, [root, subscribe, start, end, fromInitial]);

  return ref;
}

type RevealVariant = 'up' | 'blur' | 'mask' | 'scale' | 'left' | 'right' | 'clip';

/** Staged entrance for any block. `stagger` cascades its direct children. */
export function Reveal({
  as: Tag = 'div', variant = 'up', delay = 0, stagger = false, className = '', style, children, ...rest
}: {
  as?: ElementType; variant?: RevealVariant; delay?: number; stagger?: boolean;
  className?: string; style?: CSSProperties; children?: ReactNode;
} & Record<string, unknown>) {
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref}
      className={`story-reveal story-reveal--${variant}${stagger ? ' story-stagger' : ''}${inView ? ' is-in' : ''} ${className}`.trim()}
      style={{ ...style, '--reveal-delay': `${delay}ms` } as CSSProperties}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Split text: each word (or character) rises out of a mask / blur, staggered.
 * `lines` lets headings keep intentional line breaks.
 */
export function SplitText({
  text, lines, as: Tag = 'h2', by = 'word', variant = 'rise', className = '', delay = 0, id, accentLast = false,
}: {
  text?: string; lines?: string[]; as?: ElementType; by?: 'word' | 'char'; variant?: 'rise' | 'blur';
  className?: string; delay?: number; id?: string; accentLast?: boolean;
}) {
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.3 });
  const rows = lines ?? [text ?? ''];
  const label = rows.join(' ');
  let i = 0;
  return (
    <Tag
      ref={ref}
      id={id}
      aria-label={label}
      className={`story-split story-split--${variant}${inView ? ' is-in' : ''} ${className}`.trim()}
      style={{ '--split-delay': `${delay}ms` } as CSSProperties}
    >
      {rows.map((row, r) => {
        const words = row.split(' ');
        return (
          <span className="story-split-line" aria-hidden="true" key={r}>
            {words.map((word, w) => {
              const isAccent = accentLast && r === rows.length - 1 && w === words.length - 1;
              const pieces = by === 'char' ? Array.from(word) : [word];
              return (
                <span className={`story-split-word${isAccent ? ' is-accent' : ''}`} key={w}>
                  {pieces.map((piece, c) => (
                    <span className="story-split-unit" style={{ '--i': i++ } as CSSProperties} key={c}>{piece}</span>
                  ))}
                  {w < words.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}

/** Scroll-scrubbed reading: words brighten and sharpen as the reader scrolls past. */
export function ScrubText({ text, as: Tag = 'p', className = '' }: { text: string; as?: ElementType; className?: string }) {
  const ref = useScrollProgress<HTMLElement>(0.92, 0.38);
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={`story-scrub ${className}`.trim()} style={{ '--n': words.length } as CSSProperties}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <span className="story-scrub-word" style={{ '--i': i } as CSSProperties} key={i}>{word} </span>
        ))}
      </span>
    </Tag>
  );
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Numbers count up; words without digits decrypt instead. */
export function StoryStat({ value, className = '' }: { value: string; className?: string }) {
  const match = value.match(/^(\D*?)(\d+(?:\.\d+)?)(.*)$/);
  return match
    ? <CountUp prefix={match[1]} to={parseFloat(match[2])} decimals={(match[2].split('.')[1] || '').length} suffix={match[3]} className={className} />
    : <DecryptText text={value} className={className} />;
}

export function CountUp({ to, prefix = '', suffix = '', decimals = 0, duration = 1600, className = '' }: {
  to: number; prefix?: string; suffix?: string; decimals?: number; duration?: number; className?: string;
}) {
  const [ref, inView] = useInView<HTMLSpanElement>({ threshold: 0.6 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) { setN(to); return; }
    let frame = 0; const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      setN(to * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, to, duration]);
  const final = `${prefix}${to.toFixed(decimals)}${suffix}`;
  return (
    <span ref={ref} className={`story-count ${className}`.trim()} aria-label={final}>
      <span aria-hidden="true">{prefix}{n.toFixed(decimals)}{suffix}</span>
    </span>
  );
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=/<>0123456789';

export function DecryptText({ text, duration = 1100, className = '' }: { text: string; duration?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>({ threshold: 0.6 });
  const [shown, setShown] = useState(() => text.replace(/\S/g, '·'));
  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) { setShown(text); return; }
    let frame = 0; const t0 = performance.now(); let lastSwap = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      if (now - lastSwap > 45 || t === 1) {
        lastSwap = now;
        const solved = Math.floor(easeOut(t) * text.length);
        setShown(Array.from(text).map((ch, i) =>
          i < solved || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join(''));
      }
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, text, duration]);
  return (
    <span ref={ref} className={`story-decrypt ${className}`.trim()} aria-label={text}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}

/** Card with a soft light that follows the pointer (desktop pointers only). */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const move = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      node.style.setProperty('--mx', `${e.clientX - r.left}px`);
      node.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    node.addEventListener('pointermove', move);
    return () => node.removeEventListener('pointermove', move);
  }, []);
  return ref;
}

/** Scroll-drawn timeline: the line fills as you read and each beat lights up when reached. */
export function StoryTimeline({ beats }: { beats: Array<{ chapter: string; title: string; summary: string }> }) {
  const [reached, setReached] = useState(-1);
  // A beat lights up once the drawn line reaches its dot (dots sit at idx / n).
  const ref = useScrollProgress<HTMLDivElement>(0.8, 0.15, p => {
    setReached(p > 0.02 ? Math.min(beats.length - 1, Math.floor(p * beats.length)) : -1);
  });
  return (
    <div ref={ref} className="story-timeline" style={{ '--beats': beats.length } as CSSProperties}>
      <div className="story-timeline-track" aria-hidden="true"><span className="story-timeline-fill" /></div>
      <ol>
        {beats.map((beat, idx) => (
          <li key={beat.chapter} className={`story-beat${idx <= reached ? ' is-reached' : ''}${idx === reached ? ' is-current' : ''}`}>
            <span className="story-beat-dot" aria-hidden="true"><i /></span>
            <span className="eyebrow">{String(idx + 1).padStart(2, '0')} · {beat.chapter}</span>
            <h3>{beat.title}</h3>
            <p>{beat.summary}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Oversized chapter numeral that drifts against the scroll, with a drawn rule. */
export function ChapterOpener({ numeral, label, title }: { numeral: string; label: string; title: string }) {
  const ref = useScrollProgress<HTMLDivElement>(1, 0.25);
  return (
    <div ref={ref} className="story-chapter" aria-hidden="true">
      <span className="story-chapter-numeral">{numeral}</span>
      <span className="story-chapter-rule" />
      <span className="story-chapter-label">{label} — {title}</span>
    </div>
  );
}

/** Keep a sticky element's container reporting which chapter is on screen. */
export function useActiveChapter(ids: string[]) {
  const { el: root, subscribe } = useStoryRoot();
  const [active, setActive] = useState(ids[0]);
  const key = ids.join('|');
  useLayoutEffect(() => {
    if (!root) return;
    const nodes = key.split('|').map(id => root.querySelector<HTMLElement>(`[data-chapter="${id}"]`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive((visible[0].target as HTMLElement).dataset.chapter!);
    }, { root, rootMargin: '-35% 0px -60% 0px' });
    nodes.forEach(n => io.observe(n));
    // The last chapter can't scroll up into the detection band, so the bottom of the page claims it.
    const atEnd = () => {
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 4) setActive(nodes[nodes.length - 1]?.dataset.chapter ?? key);
    };
    const unsubscribe = subscribe(atEnd);
    return () => { io.disconnect(); unsubscribe(); };
  }, [root, key, subscribe]);
  return active;
}
