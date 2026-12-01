import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { runWhileVisible } from './frameLoop';

interface IridescenceBgProps {
  color?: [number, number, number];
  speed?: number;
  amplitude?: number;
  mouseReact?: boolean;
  className?: string;
  matchViewport?: boolean;
}

export const IRIDESCENCE_VERTEX_SHADER = /* glsl */ `
  uniform vec2 uUvScale;
  varying vec2 vUv;
  void main() {
    vUv = vec2(uv.x * uUvScale.x, 1.0 - (1.0 - uv.y) * uUvScale.y);
    gl_Position = vec4(position, 1.0);
  }
`;

export const IRIDESCENCE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uResolution;
  uniform vec2 uMouse;
  uniform float uAmplitude;
  uniform float uSpeed;
  uniform float uRedBias;

  varying vec2 vUv;

  void main() {
    float mr = min(uResolution.x, uResolution.y);
    vec2 uv = (vUv.xy * 2.0 - 1.0) * uResolution.xy / mr;

    uv += (uMouse - vec2(0.5)) * uAmplitude;

    float d = -uTime * 0.5 * uSpeed;
    float a = 0.0;
    for (float i = 0.0; i < 8.0; ++i) {
      a += cos(i - d - a * uv.x);
      d += sin(uv.y * i + a);
    }
    d += uTime * 0.5 * uSpeed;
    vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
    vec3 wave = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5);
    vec3 t = smoothstep(0.54, 1.0, wave);

    vec3 c0 = vec3(1.000, 1.000, 1.000); // white
    vec3 c1 = vec3(1.000, 0.937, 0.824); // #FFEFD2
    vec3 c2 = vec3(0.651, 0.784, 0.886); // #A6C8E2
    vec3 c3 = vec3(0.298, 0.804, 0.600); // #4CCD99
    vec3 c4 = vec3(1.000, 0.533, 0.510); // #FF8882
    vec3 c5 = vec3(0.557, 0.082, 0.137); // #8E1523

    float phase = 0.5 + 0.5 * sin(t.r * 3.14159 + t.g * 2.1 - t.b * 1.7);
    phase = clamp(phase + uRedBias * (1.0 - phase), 0.0, 1.0);
    vec3 palette = c0;
    palette = mix(palette, c1, smoothstep(0.00, 0.20, phase));
    palette = mix(palette, c2, smoothstep(0.20, 0.40, phase));
    palette = mix(palette, c3, smoothstep(0.40, 0.60, phase));
    palette = mix(palette, c4, smoothstep(0.60, 0.80, phase));
    palette = mix(palette, c5, smoothstep(0.80, 1.00, phase));

    gl_FragColor = vec4(palette * uColor, 1.0);
  }
`;

export function IridescenceBg({
  color = [1, 1, 1],
  speed = 0.7,
  amplitude = 0.1,
  mouseReact = false,
  className = 'studio-iridescence-bg',
  matchViewport = false,
}: IridescenceBgProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    // A soft, blurry gradient looks identical at 1x; rendering it at 2x on a
    // full-screen fixed layer was pure GPU cost every frame.
    renderer.setPixelRatio(1);
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: IRIDESCENCE_VERTEX_SHADER,
      fragmentShader: IRIDESCENCE_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Vector3(color[0], color[1], color[2]) },
        uResolution: {
          value: new THREE.Vector3(
            host.clientWidth,
            host.clientHeight,
            host.clientWidth / Math.max(1, host.clientHeight)
          ),
        },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uAmplitude: { value: amplitude },
        uSpeed: { value: speed },
        uRedBias: { value: 0.0 },
        uUvScale: { value: new THREE.Vector2(1, 1) },
      },
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h);
      if (matchViewport) {
        const vh = Math.max(h, window.innerHeight);
        material.uniforms.uResolution.value.set(w, vh, w / vh);
        material.uniforms.uUvScale.value.set(1, h / vh);
      } else {
        material.uniforms.uResolution.value.set(w, h, w / h);
        material.uniforms.uUvScale.value.set(1, 1);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    if (matchViewport) {
      window.addEventListener('resize', resize, { passive: true });
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!mouseReact) return;
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      material.uniforms.uMouse.value.set(x, y);
    };
    if (mouseReact) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }

    const startTime = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopLoop = () => {};

    if (reduced) {
      // Still image: draw once, and again whenever the size changes.
      renderer.render(scene, camera);
      ro.disconnect();
      const redraw = new ResizeObserver(() => { resize(); renderer.render(scene, camera); });
      redraw.observe(host);
      stopLoop = () => redraw.disconnect();
    } else {
      stopLoop = runWhileVisible(host, () => {
        material.uniforms.uTime.value = (performance.now() - startTime) * 0.001;
        renderer.render(scene, camera);
      }, {
        // The header copy is fully covered once the header turns solid on scroll.
        isPaused: () => !!host.closest('.is-header-scrolled'),
      });
    }

    return () => {
      stopLoop();
      ro.disconnect();
      if (matchViewport) {
        window.removeEventListener('resize', resize);
      }
      if (mouseReact) {
        window.removeEventListener('mousemove', onMouseMove);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [color, speed, amplitude, mouseReact]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
