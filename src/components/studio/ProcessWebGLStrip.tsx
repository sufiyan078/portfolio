import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ease, runWhileVisible } from './frameLoop';

export interface ProcessStepItem {
  readonly num: string;
  readonly name: string;
  readonly title: string;
  readonly desc: string;
  readonly deliverable: string;
  readonly mark: string;
}

interface ProcessWebGLStripProps {
  steps: readonly ProcessStepItem[];
  scrollProgressRef: React.MutableRefObject<number>;
  onActiveChange: (index: number) => void;
  onSelectStep: (index: number) => void;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currY);
  return currY;
}

function createCardTexture(step: ProcessStepItem): THREE.CanvasTexture {
  const w = 1024;
  const h = 620;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  ctx.clearRect(0, 0, w, h);

  // Dark midnight-velvet scrim behind the typography so white text stays crisp over silk folds
  const scrim = ctx.createRadialGradient(w * 0.42, h * 0.5, 60, w * 0.48, h * 0.5, w * 0.68);
  scrim.addColorStop(0, 'rgba(3, 7, 28, 0.72)');
  scrim.addColorStop(0.65, 'rgba(3, 7, 28, 0.48)');
  scrim.addColorStop(1, 'rgba(3, 7, 28, 0.18)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  // Crisp velvet-edge border
  ctx.strokeStyle = 'rgba(166, 206, 255, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  const padX = 60;

  // Step number
  ctx.fillStyle = '#FAAE62';
  ctx.font = '400 82px "Instrument Serif", Georgia, serif';
  ctx.fillText(step.num, padX, 114);

  // Top-right glyph circle
  ctx.strokeStyle = 'rgba(242, 239, 231, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w - padX - 24, 88, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#CAE8E8';
  ctx.font = '500 26px "Manrope", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(step.mark, w - padX - 24, 89);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Stage label
  ctx.fillStyle = '#F2C9EA';
  ctx.font = '700 23px "IBM Plex Mono", monospace';
  ctx.fillText(step.name.toUpperCase(), padX, 198);

  ctx.shadowColor = 'rgba(3, 7, 28, 0.85)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  // Headline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 54px "Manrope", Arial, sans-serif';
  const afterTitleY = wrapText(ctx, step.title, padX, 270, w - padX * 2, 64);

  // Description
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 33px "Manrope", Arial, sans-serif';
  wrapText(ctx, step.desc, padX, afterTitleY + 54, w - padX * 2, 46);

  ctx.shadowOffsetY = 0;

  // Bottom divider & outcome
  ctx.strokeStyle = 'rgba(202, 232, 232, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, h - 88);
  ctx.lineTo(w - padX, h - 88);
  ctx.stroke();

  ctx.fillStyle = '#CAE8E8';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText('OUTCOME', padX, h - 42);

  ctx.fillStyle = '#FFFBD4';
  ctx.font = '700 26px "Manrope", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(step.deliverable, w - padX, h - 41);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uCardX;
  uniform float uCurveStrength;
  uniform float uFlatZone;
  varying vec2 vUv;
  varying float vWorldX;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wx = pos.x + uCardX;
    vWorldX = wx;

    // Gentle concave cylinder: center card stays crisp; outer edges & peeking cards curve smoothly
    float dist = max(0.0, abs(wx) - uFlatZone);
    pos.z += pow(dist * 0.22, 2.0) * (0.45 * uCurveStrength);
    pos.y *= 1.0 + pow(dist * 0.16, 2.0) * (0.22 * uCurveStrength);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAberration;
  uniform float uDim;
  uniform float uVariant;
  varying vec2 vUv;
  varying float vWorldX;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Multi-octave crushed velvet fabric fold field
  float velvetFold(vec2 p, float seed) {
    vec2 q = vec2(
      valueNoise(p * 2.2 + seed),
      valueNoise(p * 2.4 - seed * 1.3 + 4.1)
    );
    vec2 r = vec2(
      valueNoise((p + q * 0.9) * 3.1 + 1.7),
      valueNoise((p - q * 0.8) * 3.4 - 2.3)
    );
    float folds = sin(p.x * 4.5 + r.x * 5.2 - p.y * 3.2) * 0.5 + 0.5;
    float mottle = valueNoise(p * 5.5 + r * 2.1);
    return mix(folds, mottle, 0.45);
  }

  void main() {
    vec2 aspectUv = vec2(vUv.x * 1.65, vUv.y);
    float seed = uVariant * 2.17;
    float eps = 0.008;

    float f0 = velvetFold(aspectUv, seed);
    float fx = velvetFold(aspectUv + vec2(eps, 0.0), seed);
    float fy = velvetFold(aspectUv + vec2(0.0, eps), seed);

    vec3 N = normalize(vec3((f0 - fx) * 10.0, (f0 - fy) * 10.0, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L = normalize(vec3(-0.45, 0.72, 0.52));

    // Velvet characteristic grazing-angle sheen (brightens angled fabric nap)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 1.45);
    float diffuse = max(dot(N, L), 0.0);
    float ridge = smoothstep(0.45, 0.92, f0) * (0.45 + 0.55 * fresnel);

    // Rich crushed velvet blue palette (midnight shadow -> royal sapphire -> electric cobalt sheen)
    vec3 shadowVelvet = vec3(0.015, 0.03, 0.12);
    vec3 deepRoyal = vec3(0.05, 0.14, 0.46);
    vec3 cobaltSilk = vec3(0.14, 0.36, 0.84);
    vec3 highlightNap = vec3(0.42, 0.68, 0.98);

    vec3 velvet = mix(shadowVelvet, deepRoyal, smoothstep(0.15, 0.62, diffuse * 0.65 + f0 * 0.45));
    velvet = mix(velvet, cobaltSilk, smoothstep(0.32, 0.78, ridge + fresnel * 0.5));
    velvet = mix(velvet, highlightNap, smoothstep(0.72, 1.0, ridge + fresnel * 0.4) * 0.72);

    // Composite crisp typography overlay with subtle RGB fringe only on far outer peeking cards
    float edge = clamp((abs(vWorldX) - 3.2) * 0.35, 0.0, 1.0);
    float shift = edge * edge * uAberration;
    float r = texture2D(uMap, vec2(clamp(vUv.x + shift, 0.0, 1.0), vUv.y)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, vec2(clamp(vUv.x - shift, 0.0, 1.0), vUv.y)).b;
    float a = texture2D(uMap, vUv).a;

    vec3 col = mix(velvet, vec3(r, g, b), a) * uDim;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function ProcessWebGLStrip({
  steps,
  scrollProgressRef,
  onActiveChange,
  onSelectStep,
}: ProcessWebGLStripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const crosshairRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0, 7.6);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cardWidth = 3.35;
    const cardHeight = 2.03;
    const gap = 0.24;
    const stride = cardWidth + gap;

    const geometry = new THREE.PlaneGeometry(cardWidth, cardHeight, 32, 18);
    const textures = steps.map((step) => {
      const tex = createCardTexture(step);
      tex.anisotropy = Math.min(8, maxAniso);
      return tex;
    });

    const meshes = steps.map((_, idx) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uMap: { value: textures[idx] },
          uCardX: { value: idx * stride },
          uCurveStrength: { value: 1.0 },
          uFlatZone: { value: 1.55 },
          uAberration: { value: 0.005 },
          uDim: { value: 1.0 },
          uVariant: { value: idx },
        },
        transparent: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData = { index: idx };
      scene.add(mesh);
      return mesh;
    });

    const updateLayout = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const isMobile = w < 760;
      const vFov = (camera.fov * Math.PI) / 180;
      const tanHalfFov = Math.tan(vFov / 2);

      if (isMobile) {
        // Fit the centered card inside ~68% of width and ~76% of height so neighboring
        // cards peek in clearly on both sides with the concave cylinder curve on all mobile screens.
        const zForWidth = cardWidth / 0.68 / (2 * tanHalfFov * camera.aspect);
        const zForHeight = cardHeight / 0.76 / (2 * tanHalfFov);
        camera.position.z = Math.max(4.4, zForWidth, zForHeight);
      } else {
        camera.position.z = 3.85;
      }

      // Sync crosshair overlay box to exact projected size of the center card
      if (crosshairRef.current) {
        const visibleHeight = 2 * tanHalfFov * camera.position.z;
        const pxPerUnit = h / visibleHeight;
        crosshairRef.current.style.width = `${Math.round(cardWidth * pxPerUnit)}px`;
        crosshairRef.current.style.height = `${Math.round(cardHeight * pxPerUnit)}px`;
      }
    };

    updateLayout();
    const ro = new ResizeObserver(updateLayout);
    ro.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.index as number;
        onSelectStep(idx);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    let smoothPos = scrollProgressRef.current * (steps.length - 1);
    let lastReported = -1;
    const renderLoop = (dt: number) => {
      const targetPos = scrollProgressRef.current * (steps.length - 1);
      smoothPos += (targetPos - smoothPos) * ease(0.16, dt);

      const nearest = Math.max(0, Math.min(steps.length - 1, Math.round(smoothPos)));
      if (nearest !== lastReported) {
        lastReported = nearest;
        onActiveChange(nearest);
      }

      const isMobile = container.clientWidth < 760;
      const curveStrength = isMobile ? 3.6 : 1.05;
      const flatZone = isMobile ? 1.05 : 1.55;

      meshes.forEach((mesh, idx) => {
        const worldX = (idx - smoothPos) * stride;
        mesh.position.x = worldX;
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uCardX.value = worldX;
        mat.uniforms.uCurveStrength.value = curveStrength;
        mat.uniforms.uFlatZone.value = flatZone;
        mat.uniforms.uDim.value = Math.max(0.72, 1.0 - Math.abs(idx - smoothPos) * 0.1);
      });

      renderer.render(scene, camera);
    };

    const stopLoop = runWhileVisible(container, renderLoop);

    return () => {
      stopLoop();
      ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      geometry.dispose();
      textures.forEach((t) => t.dispose());
      meshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [steps, scrollProgressRef, onActiveChange, onSelectStep]);

  return (
    <div className="process-webgl-wrap" ref={containerRef}>
      <div className="process-webgl-crosshairs" ref={crosshairRef} aria-hidden="true">
        <span className="ch ch-tl">+</span>
        <span className="ch ch-tr">+</span>
        <span className="ch ch-bl">+</span>
        <span className="ch ch-br">+</span>
      </div>
    </div>
  );
}
