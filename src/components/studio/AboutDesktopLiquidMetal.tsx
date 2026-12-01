import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ease, runWhileVisible } from './frameLoop';

interface AboutDesktopLiquidMetalProps {
  cardsContainerRef: React.RefObject<HTMLDivElement | null>;
  hoveredIndex?: number | null;
  selector?: string | null;
  variantOffset?: number;
  borderRadius?: number;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uVariant;
  uniform float uHover;
  uniform float uRadius;
  uniform vec2 uSize;
  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  float metalHeight(vec2 p, float t, float seed) {
    vec2 q = vec2(
      sin(p.x * 2.1 + p.y * 1.4 + t * 0.35 + seed),
      cos(p.y * 2.3 - p.x * 1.3 - t * 0.28 + seed * 1.7)
    );
    vec2 r = vec2(
      sin((p.x + q.x * 0.85) * 2.8 - p.y * 1.6 + t * 0.22),
      cos((p.y + q.y * 0.85) * 2.6 + p.x * 1.5 - t * 0.19)
    );
    return sin(p.x * 1.8 + r.x * 1.9) * 0.55 + cos(p.y * 2.0 - r.y * 1.7) * 0.45;
  }

  void main() {
    vec2 pixelPos = (vUv - 0.5) * uSize;
    float d = sdRoundedBox(pixelPos, uSize * 0.5, uRadius);
    float alpha = 1.0 - smoothstep(-1.0, 0.75, d);
    if (alpha <= 0.001) discard;

    float aspect = max(1.0, uSize.x / max(1.0, uSize.y));
    vec2 aspectUv = vec2(vUv.x * aspect * 0.65, vUv.y * 0.9);
    float seed = uVariant * 1.37;
    float eps = 0.004;

    float h0 = metalHeight(aspectUv, uTime, seed);
    float hx = metalHeight(aspectUv + vec2(eps, 0.0), uTime, seed);
    float hy = metalHeight(aspectUv + vec2(0.0, eps), uTime, seed);

    vec3 N = normalize(vec3((h0 - hx) * 18.0, (h0 - hy) * 18.0, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 R = reflect(-V, N);

    float env = R.x * 0.65 + R.y * 0.55 + h0 * 0.28;
    float band1 = smoothstep(-0.45, 0.08, env);
    float band2 = smoothstep(0.06, 0.42, env);
    float crest = smoothstep(0.42, 0.68, env);

    vec3 obsidian = vec3(0.03, 0.04, 0.07);
    vec3 steelBlue = vec3(0.24, 0.34, 0.46);
    vec3 silver = vec3(0.76, 0.83, 0.90);
    vec3 highlight = vec3(1.0, 1.0, 1.0);

    vec3 metal = mix(obsidian, steelBlue, band1);
    metal = mix(metal, silver, band2);
    metal = mix(metal, highlight, crest);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
    float prismPhase = env * 4.5 + uVariant * 0.9;
    vec3 goldTint = vec3(0.98, 0.68, 0.38);
    vec3 iceTint = vec3(0.45, 0.78, 0.98);
    vec3 accentRim = mix(iceTint, goldTint, 0.5 + 0.5 * sin(prismPhase));
    metal += accentRim * fresnel * (0.34 + uHover * 0.16);

    vec3 L = normalize(vec3(0.45, 0.65, 0.6));
    float spec = pow(max(dot(R, L), 0.0), 28.0);
    metal += vec3(0.95, 0.97, 1.0) * spec * (0.52 + uHover * 0.2);

    // Subtle dark obsidian scrim across text area so typography stays razor-sharp
    float textDist = length((vUv - vec2(0.42, 0.5)) * vec2(0.85, 1.15));
    float scrim = smoothstep(0.95, 0.15, textDist) * 0.68 + 0.14;
    metal = mix(metal, vec3(0.025, 0.035, 0.06), scrim);

    gl_FragColor = vec4(metal, alpha);
  }
`;

export function AboutDesktopLiquidMetal({
  cardsContainerRef,
  hoveredIndex = null,
  selector = '.about-principle-card',
  variantOffset = 0,
  borderRadius = 12,
}: AboutDesktopLiquidMetalProps) {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef<number | null>(hoveredIndex);
  hoveredRef.current = hoveredIndex;
  const variantOffsetRef = useRef<number>(variantOffset);
  variantOffsetRef.current = variantOffset;

  useEffect(() => {
    const host = canvasHostRef.current;
    const container = cardsContainerRef.current;
    if (!host || !container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(renderer.domElement);

    const cardEls = selector
      ? Array.from(container.querySelectorAll<HTMLElement>(selector))
      : [container];

    const geometry = new THREE.PlaneGeometry(1, 1);
    const meshes = cardEls.map((_, idx) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uVariant: { value: idx + variantOffsetRef.current },
          uHover: { value: 0 },
          uRadius: { value: borderRadius },
          uSize: { value: new THREE.Vector2(400, 120) },
        },
        transparent: true,
      });
      const mesh = new THREE.Mesh(geometry, mat);
      scene.add(mesh);
      return mesh;
    });

    const syncLayout = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);

      camera.left = 0;
      camera.right = w;
      camera.top = h;
      camera.bottom = 0;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      cardEls.forEach((el, idx) => {
        const mesh = meshes[idx];
        if (!mesh) return;
        const isSelf = el === container;
        const cw = Math.max(1, el.offsetWidth);
        const ch = Math.max(1, el.offsetHeight);
        const cx = (isSelf ? 0 : el.offsetLeft) + cw * 0.5;
        const cy = h - ((isSelf ? 0 : el.offsetTop) + ch * 0.5);

        mesh.position.set(cx, cy, 0);
        mesh.scale.set(cw, ch, 1);
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uSize.value.set(cw, ch);
      });
    };

    syncLayout();
    const ro = new ResizeObserver(syncLayout);
    ro.observe(container);
    if (selector) cardEls.forEach((el) => ro.observe(el));

    const hoverValues = cardEls.map(() => 0);
    let smoothVariantOffset = variantOffsetRef.current;
    const renderLoop = (dt: number) => {
      const t = performance.now() * 0.001;
      smoothVariantOffset += (variantOffsetRef.current - smoothVariantOffset) * ease(0.08, dt);
      meshes.forEach((mesh, idx) => {
        const target = hoveredRef.current === idx ? 1 : 0;
        hoverValues[idx] += (target - hoverValues[idx]) * ease(0.12, dt);
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t;
        mat.uniforms.uVariant.value = idx + smoothVariantOffset;
        mat.uniforms.uHover.value = hoverValues[idx];
      });
      renderer.render(scene, camera);
    };

    const stopLoop = runWhileVisible(host, renderLoop);

    return () => {
      stopLoop();
      ro.disconnect();
      geometry.dispose();
      meshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [cardsContainerRef, selector, borderRadius]);

  return (
    <div
      ref={canvasHostRef}
      className="about-desktop-metal-bg"
      aria-hidden="true"
    />
  );
}
