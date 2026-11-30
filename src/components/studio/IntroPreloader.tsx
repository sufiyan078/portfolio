import { useEffect, useMemo, useRef, useState } from 'react';
import { PreloaderParticles3D } from './PreloaderParticles3D';

const NAME_WORDMARK = 'Sufiyan Ahmed';
const DOMAIN_WORDMARK = 'sufiyanahmed.com';

export function IntroPreloader() {
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [exitingLetters, setExitingLetters] = useState(false);
  const [exitingCurtain, setExitingCurtain] = useState(false);
  const [percent, setPercent] = useState(0);
  const markRef = useRef<HTMLDivElement>(null);
  const skippedRef = useRef(false);

  const isDomain = percent > 50;
  const nameChars = useMemo(() => NAME_WORDMARK.split(''), []);
  const domainChars = useMemo(() => DOMAIN_WORDMARK.split(''), []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPercent(100);
      if (markRef.current) markRef.current.style.setProperty('--empty', '-15%');
      const t = window.setTimeout(() => setExitingCurtain(true), 120);
      const t2 = window.setTimeout(() => setVisible(false), 480);
      return () => {
        window.clearTimeout(t);
        window.clearTimeout(t2);
      };
    }

    let rafId = 0;
    let pauseTimer = 0;
    let curtainTimer = 0;
    let removeTimer = 0;
    let disposed = false;

    const triggerExit = () => {
      if (disposed) return;
      setExitingLetters(true);
      curtainTimer = window.setTimeout(() => {
        if (!disposed) setExitingCurtain(true);
      }, 480);
      removeTimer = window.setTimeout(() => {
        if (!disposed) setVisible(false);
      }, 1850);
    };

    const start = () => {
      if (disposed) return;
      setReady(true);

      const duration = 4200;
      const startTime = performance.now();

      const tick = (now: number) => {
        if (disposed || skippedRef.current) return;
        const elapsed = now - startTime;
        const p91Time = duration * 0.91;
        let progress = 0;

        if (elapsed < p91Time) {
          progress = (elapsed / p91Time) * 0.91;
        } else {
          // Accelerate 91% -> 100% finish (~140ms)
          const tailProgress = Math.min(1, (elapsed - p91Time) / 140);
          progress = 0.91 + tailProgress * 0.09;
        }

        const currentPct = Math.round(progress * 100);
        const emptyPct = 95 - progress * 110;

        setPercent(currentPct);
        if (markRef.current) {
          markRef.current.style.setProperty('--empty', `${emptyPct.toFixed(2)}%`);
        }

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setPercent(100);
          if (markRef.current) markRef.current.style.setProperty('--empty', '-15%');
          pauseTimer = window.setTimeout(triggerExit, 220);
        }
      };

      rafId = requestAnimationFrame(tick);
    };

    let fontFallback = window.setTimeout(start, 450);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        window.clearTimeout(fontFallback);
        start();
      });
    }

    const skip = () => {
      if (skippedRef.current) return;
      skippedRef.current = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(pauseTimer);
      setPercent(100);
      if (markRef.current) markRef.current.style.setProperty('--empty', '-15%');
      triggerExit();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip();
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      disposed = true;
      window.clearTimeout(fontFallback);
      cancelAnimationFrame(rafId);
      window.clearTimeout(pauseTimer);
      window.clearTimeout(curtainTimer);
      window.clearTimeout(removeTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!visible) return null;

  const handleClickSkip = () => {
    if (skippedRef.current) return;
    skippedRef.current = true;
    setPercent(100);
    if (markRef.current) markRef.current.style.setProperty('--empty', '-15%');
    setExitingLetters(true);
    window.setTimeout(() => setExitingCurtain(true), 200);
    window.setTimeout(() => setVisible(false), 1000);
  };

  const renderChars = (list: string[], prefix: string) => {
    const center = (list.length - 1) / 2;
    return list.map((char, idx) => {
      const dist = Math.abs(idx - center);
      const enterDelay = `${(dist * 0.026).toFixed(3)}s`;
      const exitDelay = `${(idx * 0.024).toFixed(3)}s`;
      return (
        <span
          key={`${prefix}-${idx}`}
          className="intro-loader-char"
          style={{
            transitionDelay: exitingLetters ? exitDelay : enterDelay,
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      );
    });
  };

  return (
    <div
      className={`intro-loader${ready ? ' is-ready' : ''}${isDomain ? ' is-domain' : ''}${exitingLetters ? ' is-exiting-letters' : ''}${exitingCurtain ? ' is-exiting-curtain' : ''}`}
      role="status"
      aria-label="Loading portfolio"
      onClick={handleClickSkip}
    >
      <PreloaderParticles3D />
      <div ref={markRef} className="intro-loader-mark notranslate" translate="no" aria-hidden="true">
        <div className="intro-loader-phrase intro-loader-phrase--name">
          <span className="intro-loader-word intro-loader-word--base">
            {renderChars(nameChars, 'n')}
          </span>
          <span className="intro-loader-word intro-loader-word--fill">
            {renderChars(nameChars, 'nf')}
          </span>
        </div>

        <div className="intro-loader-phrase intro-loader-phrase--domain">
          <span className="intro-loader-word intro-loader-word--base">
            {renderChars(domainChars, 'd')}
          </span>
          <span className="intro-loader-word intro-loader-word--fill">
            {renderChars(domainChars, 'df')}
          </span>
        </div>
      </div>

      <div className="intro-loader-count" aria-hidden="true">
        <span>{percent}</span>
        <span className="intro-loader-pct">%</span>
      </div>
    </div>
  );
}
