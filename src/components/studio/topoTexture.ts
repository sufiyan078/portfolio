/**
 * Embossed topographic-contour texture shared by the Selected Work project tabs
 * and the case-study hero visuals. Rendered once per variant with a tiny
 * WebGL pass, then cached as a PNG data URL (no per-frame GPU cost).
 */
import * as THREE from 'three';
import type { ProjectId } from './projectPresentation';

const VARIANTS: Array<{ offset: [number, number]; scale: [number, number]; bands: number; angle: number }> = [
  { offset: [2.1, 4.3], scale: [4.2, 1.7], bands: 18.0, angle: 0.0 },
  { offset: [9.4, 1.8], scale: [3.6, 1.9], bands: 15.0, angle: 0.45 },
  { offset: [5.7, 8.6], scale: [4.8, 1.5], bands: 20.0, angle: -0.35 },
  { offset: [13.2, 6.1], scale: [3.3, 1.6], bands: 14.0, angle: 0.22 },
];

/** Same order as the Selected Work tabs, so each project keeps its own contours. */
export const TOPO_VARIANT: Record<ProjectId, number> = { 'mission-01': 0, 'mission-03': 1, 'mission-02': 2, 'mission-04': 3 };

const FRAGMENT = `
  precision highp float;
  uniform vec2 uOffset;
  uniform vec2 uScale;
  uniform float uBands;
  uniform float uAngle;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.56;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 1.85;
      a *= 0.44;
    }
    return v;
  }

  vec2 warpCoord(vec2 uv) {
    vec2 c = uv - 0.5;
    float cs = cos(uAngle);
    float sn = sin(uAngle);
    vec2 r = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) + 0.5;
    return r * uScale + uOffset;
  }

  float heightAt(vec2 p) {
    float e = fbm(p);
    float s = e * uBands;
    float id = floor(s);
    float f = smoothstep(0.38, 0.54, fract(s));
    return (id + f) / uBands;
  }

  void main() {
    vec2 p = warpCoord(vUv);
    float e = fbm(p);
    float s = e * uBands;
    float f = fract(s);
    float eps = 0.0035;
    float h0 = heightAt(p);
    float hx = heightAt(p + vec2(eps, 0.0));
    float hy = heightAt(p + vec2(0.0, eps));
    vec3 n = normalize(vec3((h0 - hx) / eps, (h0 - hy) / eps, 2.4));
    vec3 lightDir = normalize(vec3(-0.65, 0.75, 0.42));
    float diff = clamp(dot(n, lightDir), 0.0, 1.0);
    float ao = smoothstep(0.0, 0.36, f);
    float rim = pow(clamp(1.0 - abs(f - 0.46) * 7.0, 0.0, 1.0), 1.5) * diff;
    float shade = mix(0.08, 0.72, diff) * mix(0.38, 1.0, ao) + rim * 0.16 + h0 * 0.12;
    gl_FragColor = vec4(vec3(clamp(shade, 0.0, 0.85)), 1.0);
  }
`;

const cache = new Map<number, string>();

/** PNG data URLs for the requested variants (rendered in one pass, then cached). */
export function getTopoTextures(indices: number[]): string[] {
  const missing = [...new Set(indices.map(i => i % VARIANTS.length))].filter(i => !cache.has(i));
  if (missing.length) {
    const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: false });
    renderer.setSize(1280, 480, false);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uOffset: { value: new THREE.Vector2() },
        uScale: { value: new THREE.Vector2() },
        uBands: { value: 18.0 },
        uAngle: { value: 0.0 },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }',
      fragmentShader: FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geometry, material));
    for (const i of missing) {
      const v = VARIANTS[i];
      material.uniforms.uOffset.value.set(v.offset[0], v.offset[1]);
      material.uniforms.uScale.value.set(v.scale[0], v.scale[1]);
      material.uniforms.uBands.value = v.bands;
      material.uniforms.uAngle.value = v.angle;
      renderer.render(scene, camera);
      cache.set(i, renderer.domElement.toDataURL('image/png'));
    }
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return indices.map(i => cache.get(i % VARIANTS.length)!);
}
