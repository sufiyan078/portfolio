import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface IridescenceBgProps {
  color?: [number, number, number];
  speed?: number;
  amplitude?: number;
  mouseReact?: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uResolution;
  uniform vec2 uMouse;
  uniform float uAmplitude;
  uniform float uSpeed;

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
    col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5) * uColor;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function IridescenceBg({
  color = [1, 1, 1],
  speed = 0.7,
  amplitude = 0.1,
  mouseReact = true,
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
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
      material.uniforms.uResolution.value.set(w, h, w / h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onMouseMove = (e: MouseEvent) => {
      if (!mouseReact) return;
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      material.uniforms.uMouse.value.set(x, y);
    };
    if (mouseReact) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startTime = performance.now();
    let rafId = 0;

    const renderLoop = () => {
      material.uniforms.uTime.value = prefersReduced
        ? 0
        : (performance.now() - startTime) * 0.001;
      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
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

  return <div ref={hostRef} className="studio-iridescence-bg" aria-hidden="true" />;
}
