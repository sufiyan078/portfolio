import { useEffect, type RefObject } from 'react';
import * as THREE from 'three';

interface FluidPortraitRevealProps {
  containerRef: RefObject<HTMLDivElement | null>;
  imageSrc?: string;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const SIM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uPrev;
  uniform vec2 uPointer;
  uniform vec2 uPrevPointer;
  uniform float uRadius;
  uniform float uStrength;
  uniform float uDecay;
  uniform float uAspect;
  uniform float uTime;
  uniform vec2 uTexel;

  varying vec2 vUv;

  void main() {
    vec2 swirl = vec2(
      sin(vUv.y * 11.0 + uTime * 2.2),
      cos(vUv.x * 11.0 - uTime * 1.9)
    ) * 0.0018;

    vec2 uv = clamp(vUv - swirl, 0.0, 1.0);
    float c = texture2D(uPrev, uv).r;
    float l = texture2D(uPrev, clamp(uv - vec2(uTexel.x, 0.0), 0.0, 1.0)).r;
    float r = texture2D(uPrev, clamp(uv + vec2(uTexel.x, 0.0), 0.0, 1.0)).r;
    float t = texture2D(uPrev, clamp(uv + vec2(0.0, uTexel.y), 0.0, 1.0)).r;
    float b = texture2D(uPrev, clamp(uv - vec2(0.0, uTexel.y), 0.0, 1.0)).r;

    float diffused = c * 0.56 + (l + r + t + b) * 0.11;
    float val = diffused * uDecay;

    if (uStrength > 0.001) {
      vec2 pa = vUv - uPrevPointer;
      vec2 ba = uPointer - uPrevPointer;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
      vec2 d = (pa - ba * h) * vec2(uAspect, 1.0);
      float dist = length(d);
      float splat = smoothstep(uRadius, 0.0, dist);
      splat = pow(splat, 1.35) * uStrength;
      val = max(val, min(1.0, val + splat));
    }

    gl_FragColor = vec4(val, 0.0, 0.0, 1.0);
  }
`;

const DISPLAY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uTrail;
  uniform sampler2D uImage;
  uniform float uCardAspect;
  uniform float uImageAspect;
  uniform float uImageReady;
  uniform vec2 uTexel;

  varying vec2 vUv;

  vec2 getCoverUv(vec2 uv) {
    vec2 scale = vec2(1.0);
    if (uCardAspect > uImageAspect) {
      scale.y = uImageAspect / max(uCardAspect, 0.001);
    } else {
      scale.x = uCardAspect / max(uImageAspect, 0.001);
    }
    vec2 outUv = vec2(
      (uv.x - 0.5) * scale.x + 0.5,
      1.0 - (1.0 - uv.y) * scale.y
    );
    // Keep the portrait head/face centered cleanly near the upper-middle
    outUv.y = clamp(outUv.y - (1.0 - scale.y) * 0.12, 0.0, 1.0);
    return clamp(outUv, 0.002, 0.998);
  }

  void main() {
    if (uImageReady < 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float m0 = texture2D(uTrail, vUv).r;
    float mx = texture2D(uTrail, clamp(vUv + vec2(uTexel.x * 2.0, 0.0), 0.0, 1.0)).r;
    float my = texture2D(uTrail, clamp(vUv + vec2(0.0, uTexel.y * 2.0), 0.0, 1.0)).r;

    vec2 grad = vec2(m0 - mx, m0 - my);
    vec2 baseUv = getCoverUv(vUv);
    vec2 refractedUv = clamp(baseUv + grad * 0.075, 0.002, 0.998);

    vec4 photo = texture2D(uImage, refractedUv);
    float alpha = smoothstep(0.04, 0.34, m0);

    float edge = smoothstep(0.03, 0.24, m0) * (1.0 - smoothstep(0.24, 0.62, m0));
    float sheen = clamp(length(grad) * 3.8, 0.0, 1.0) * edge * 0.35;

    vec3 col = clamp(photo.rgb + vec3(sheen), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function FluidPortraitReveal({
  containerRef,
  imageSrc = '/sufiyan-portrait.jpg',
}: FluidPortraitRevealProps) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const simScene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = 'about-fluid-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const simRes = 256;
    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };
    let rtA = new THREE.WebGLRenderTarget(simRes, simRes, rtOpts);
    let rtB = new THREE.WebGLRenderTarget(simRes, simRes, rtOpts);

    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: SIM_FRAGMENT_SHADER,
      uniforms: {
        uPrev: { value: rtA.texture },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uRadius: { value: 0.16 },
        uStrength: { value: 0 },
        uDecay: { value: 0.955 },
        uAspect: { value: 1 },
        uTime: { value: 0 },
        uTexel: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
      depthTest: false,
      depthWrite: false,
    });

    const displayMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: DISPLAY_FRAGMENT_SHADER,
      uniforms: {
        uTrail: { value: rtB.texture },
        uImage: { value: null },
        uCardAspect: { value: 1 },
        uImageAspect: { value: 0.85 },
        uImageReady: { value: 0 },
        uTexel: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    simScene.add(new THREE.Mesh(geometry, simMaterial));
    scene.add(new THREE.Mesh(geometry, displayMaterial));

    const loader = new THREE.TextureLoader();
    let portraitTex: THREE.Texture | null = null;
    loader.load(imageSrc, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      portraitTex = tex;
      const img = tex.image as HTMLImageElement | undefined;
      if (img && img.width && img.height) {
        displayMaterial.uniforms.uImageAspect.value = img.width / img.height;
      }
      displayMaterial.uniforms.uImage.value = tex;
      displayMaterial.uniforms.uImageReady.value = 1;
    });

    const syncSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      simMaterial.uniforms.uAspect.value = aspect;
      displayMaterial.uniforms.uCardAspect.value = aspect;
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let energy = 0;
    let pendingStrength = 0;
    let pendingRadius = 0.16;
    const pointer = new THREE.Vector2(0.5, 0.5);
    const prevPointer = new THREE.Vector2(0.5, 0.5);
    let hasPrev = false;

    const startLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      const decay = Math.pow(0.09, dt);
      simMaterial.uniforms.uDecay.value = decay;
      simMaterial.uniforms.uTime.value = now * 0.001;
      simMaterial.uniforms.uPrev.value = rtA.texture;
      simMaterial.uniforms.uPointer.value.copy(pointer);
      simMaterial.uniforms.uPrevPointer.value.copy(hasPrev ? prevPointer : pointer);
      simMaterial.uniforms.uStrength.value = pendingStrength;
      simMaterial.uniforms.uRadius.value = pendingRadius;

      renderer.setRenderTarget(rtB);
      renderer.render(simScene, camera);
      renderer.setRenderTarget(null);

      displayMaterial.uniforms.uTrail.value = rtB.texture;
      renderer.render(scene, camera);

      const tmp = rtA;
      rtA = rtB;
      rtB = tmp;

      if (pendingStrength > 0) {
        energy = 1;
        pendingStrength = 0;
      } else {
        energy *= decay;
      }
      prevPointer.copy(pointer);
      hasPrev = true;

      if (energy > 0.003) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        hasPrev = false;
        renderer.clear();
      }
    };

    const injectAt = (clientX: number, clientY: number, strength: number, radius: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = THREE.MathUtils.clamp((clientX - rect.left) / rect.width, 0, 1);
      const ny = THREE.MathUtils.clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
      if (!hasPrev) prevPointer.set(nx, ny);
      pointer.set(nx, ny);
      pendingStrength = Math.max(pendingStrength, strength);
      pendingRadius = radius;
      startLoop();
    };

    const onPointerEnter = (e: PointerEvent) => {
      hasPrev = false;
      injectAt(e.clientX, e.clientY, 0.85, 0.17);
    };

    const onPointerMove = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch';
      injectAt(e.clientX, e.clientY, 0.9, isTouch ? 0.22 : 0.17);
    };

    const onPointerDown = (e: PointerEvent) => {
      hasPrev = false;
      injectAt(e.clientX, e.clientY, 1.0, 0.28);
    };

    const onPointerLeave = () => {
      hasPrev = false;
    };

    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointerenter', onPointerEnter);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
      geometry.dispose();
      simMaterial.dispose();
      displayMaterial.dispose();
      rtA.dispose();
      rtB.dispose();
      portraitTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [containerRef, imageSrc]);

  return null;
}
