import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  IRIDESCENCE_FRAGMENT_SHADER,
  IRIDESCENCE_VERTEX_SHADER,
} from './IridescenceBg';

const NAME_WORDMARK = 'Sufiyan Ahmed';
const DOMAIN_WORDMARK = 'sufiyanahmed.com';

export function IntroPreloader() {
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [exitingLetters, setExitingLetters] = useState(false);
  const [exitingCurtain, setExitingCurtain] = useState(false);
  const [percent, setPercent] = useState(0);
  const markRef = useRef<HTMLDivElement>(null);
  const nameFillRef = useRef<HTMLSpanElement>(null);
  const domainFillRef = useRef<HTMLSpanElement>(null);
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

  useEffect(() => {
    if (!visible) return;
    const fills = [nameFillRef.current, domainFillRef.current].filter(
      (el): el is HTMLSpanElement => Boolean(el)
    );
    if (!fills.length) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const glRenderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    glRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: IRIDESCENCE_VERTEX_SHADER,
      fragmentShader: IRIDESCENCE_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Vector3(1, 1, 1) },
        uResolution: { value: new THREE.Vector3(1, 1, 1) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uAmplitude: { value: 0.1 },
        uSpeed: { value: 0.65 },
        uRedBias: { value: 0.48 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const startTime = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const drawFrame = () => {
      material.uniforms.uTime.value = (performance.now() - startTime) * 0.001;

      for (const fill of fills) {
        const phrase = fill.parentElement;
        if (!phrase || parseFloat(getComputedStyle(phrase).opacity) <= 0.01) continue;

        const canvas = fill.querySelector<HTMLCanvasElement>('.intro-loader-wave-canvas');
        if (!canvas) continue;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        const cRect = canvas.getBoundingClientRect();
        const cw = Math.max(1, cRect.width);
        const ch = Math.max(1, cRect.height);
        const pw = Math.round(cw * dpr);
        const ph = Math.round(ch * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }

        glRenderer.setSize(cw, ch, false);
        const viewAspect = window.innerHeight / Math.max(1, window.innerWidth);
        const virtualH = Math.max(ch, cw * Math.max(0.55, viewAspect));
        material.uniforms.uResolution.value.set(cw, virtualH, cw / virtualH);
        glRenderer.render(scene, camera);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#000000';
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';

        const chars = fill.querySelectorAll<HTMLElement>('.intro-loader-char');
        for (const span of chars) {
          const txt = span.textContent;
          if (!txt || !txt.trim()) continue;
          const cs = getComputedStyle(span);
          const op = parseFloat(cs.opacity);
          if (op <= 0.01) continue;
          const r = span.getBoundingClientRect();
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const m = ctx.measureText('Hg');
          const ascent = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.78;
          const descent = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * 0.22;
          const fontH = ascent + descent;
          const baselineY = r.top - cRect.top + (r.height - fontH) * 0.5 + ascent;
          ctx.globalAlpha = op;
          ctx.fillText(txt, r.left - cRect.left, baselineY);
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(glRenderer.domElement, 0, 0, cw, ch);
        ctx.globalCompositeOperation = 'source-over';
      }

      rafId = requestAnimationFrame(drawFrame);
    };
    drawFrame();

    return () => {
      cancelAnimationFrame(rafId);
      geometry.dispose();
      material.dispose();
      glRenderer.dispose();
    };
  }, [visible]);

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
            ['--char-delay' as string]: `${(-idx * 0.28).toFixed(2)}s`,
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
      <div ref={markRef} className="intro-loader-mark notranslate" translate="no" aria-hidden="true">
        <div className="intro-loader-phrase intro-loader-phrase--name">
          <span className="intro-loader-word intro-loader-word--base">
            {renderChars(nameChars, 'n')}
          </span>
          <span ref={nameFillRef} className="intro-loader-word intro-loader-word--fill">
            <canvas className="intro-loader-wave-canvas" aria-hidden="true" />
            {renderChars(nameChars, 'nf')}
          </span>
        </div>

        <div className="intro-loader-phrase intro-loader-phrase--domain">
          <span className="intro-loader-word intro-loader-word--base">
            {renderChars(domainChars, 'd')}
          </span>
          <span ref={domainFillRef} className="intro-loader-word intro-loader-word--fill">
            <canvas className="intro-loader-wave-canvas" aria-hidden="true" />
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
