import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ease, runWhileVisible } from './frameLoop';

export interface WhyMeCardItem {
  num: string;
  tag: string;
  title: string;
  text: string;
  proof: string;
}

interface AboutWhyWebGLStripProps {
  items: WhyMeCardItem[];
  scrollProgressRef: React.MutableRefObject<number>;
  onActiveChange: (index: number) => void;
  onSelect: (index: number) => void;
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
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

function createWhyCardOverlayTexture(item: WhyMeCardItem): THREE.CanvasTexture {
  const w = 1024;
  const h = 620;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  ctx.clearRect(0, 0, w, h);

  // Dark obsidian scrim behind typography so white & gold text stays crisp over chrome highlights
  const textScrim = ctx.createRadialGradient(w * 0.42, h * 0.5, 60, w * 0.48, h * 0.5, w * 0.68);
  textScrim.addColorStop(0, 'rgba(6, 9, 15, 0.86)');
  textScrim.addColorStop(0.65, 'rgba(6, 9, 15, 0.64)');
  textScrim.addColorStop(1, 'rgba(6, 9, 15, 0.28)');
  ctx.fillStyle = textScrim;
  ctx.fillRect(0, 0, w, h);

  // Crisp metallic chrome edge frame
  ctx.strokeStyle = 'rgba(226, 236, 248, 0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  // Step number pill (molten gold accent on dark obsidian)
  ctx.fillStyle = 'rgba(250, 174, 98, 0.16)';
  ctx.strokeStyle = 'rgba(250, 174, 98, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 54, 86, 46, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FAAE62';
  ctx.font = '700 28px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.num, 99, 77);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Top-right tag label
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 21px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(item.tag.toUpperCase(), w - 56, 84);
  ctx.textAlign = 'left';

  // Crisp shadow for razor-sharp readability over chrome highlights
  ctx.shadowColor = 'rgba(3, 5, 10, 0.9)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  // Main headline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 46px "Space Grotesk", system-ui, -apple-system, sans-serif';
  const afterTitleY = wrapText(ctx, item.title, 56, 204, w - 112, 56);

  // Body description with stronger weight & full contrast for mobile legibility
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 32px "Space Grotesk", system-ui, -apple-system, sans-serif';
  wrapText(ctx, item.text, 56, afterTitleY + 38, w - 112, 46);

  ctx.shadowOffsetY = 0;

  // Bottom divider & proof row
  ctx.strokeStyle = 'rgba(220, 232, 246, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, h - 98);
  ctx.lineTo(w - 56, h - 98);
  ctx.stroke();

  ctx.fillStyle = '#E4ECF5';
  ctx.font = '700 19px "JetBrains Mono", "Courier New", monospace';
  ctx.fillText('STACK & FOCUS', 56, h - 50);

  ctx.fillStyle = '#FAAE62';
  ctx.font = '700 23px "Space Grotesk", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(item.proof, w - 56, h - 48);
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

    float dist = max(0.0, abs(wx) - uFlatZone);
    pos.z += pow(dist * 0.22, 2.0) * (0.45 * uCurveStrength);
    pos.y *= 1.0 + pow(dist * 0.16, 2.0) * (0.22 * uCurveStrength);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uDim;
  uniform float uTime;
  uniform float uVariant;
  varying vec2 vUv;
  varying float vWorldX;

  // Domain-warped height field for crisp, sculpted molten chrome folds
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
    vec2 aspectUv = vec2(vUv.x * 1.65, vUv.y);
    float seed = uVariant * 1.37;
    float eps = 0.004;

    float h0 = metalHeight(aspectUv, uTime, seed);
    float hx = metalHeight(aspectUv + vec2(eps, 0.0), uTime, seed);
    float hy = metalHeight(aspectUv + vec2(0.0, eps), uTime, seed);

    // Steep normal for sharp, glassy chrome reflections (zero blur)
    vec3 N = normalize(vec3((h0 - hx) * 18.0, (h0 - hy) * 18.0, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 R = reflect(-V, N);

    // Obsidian-to-chrome reflection bands (native to #0E131A obsidian About Me section)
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

    // Subtle molten gold & icy-cyan Fresnel rim along steep liquid folds
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
    float prismPhase = env * 4.5 + uVariant * 0.9;
    vec3 goldTint = vec3(0.98, 0.68, 0.38);
    vec3 iceTint = vec3(0.45, 0.78, 0.98);
    vec3 accentRim = mix(iceTint, goldTint, 0.5 + 0.5 * sin(prismPhase));
    metal += accentRim * fresnel * 0.34;

    // Sharp directional specular glint
    vec3 L = normalize(vec3(0.45, 0.65, 0.6));
    float spec = pow(max(dot(R, L), 0.0), 28.0);
    metal += vec3(0.95, 0.97, 1.0) * spec * 0.55;

    // Composite razor-sharp text & UI overlay on top of the liquid metal
    vec4 overlay = texture2D(uMap, vUv);
    vec3 col = mix(metal, overlay.rgb, overlay.a) * uDim;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function AboutWhyWebGLStrip({
  items,
  scrollProgressRef,
  onActiveChange,
  onSelect,
}: AboutWhyWebGLStripProps) {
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
    camera.position.set(0, 0, 5.2);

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
    const textures = items.map((item) => {
      const tex = createWhyCardOverlayTexture(item);
      tex.anisotropy = Math.min(8, maxAniso);
      return tex;
    });

    const meshes = items.map((_, idx) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uMap: { value: textures[idx] },
          uCardX: { value: -idx * stride },
          uCurveStrength: { value: 3.4 },
          uFlatZone: { value: 1.1 },
          uDim: { value: 1.0 },
          uTime: { value: 0.0 },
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

      const vFov = (camera.fov * Math.PI) / 180;
      const tanHalfFov = Math.tan(vFov / 2);
      const zForWidth = cardWidth / 0.8 / (2 * tanHalfFov * camera.aspect);
      const zForHeight = cardHeight / 0.84 / (2 * tanHalfFov);
      camera.position.z = Math.max(3.85, zForWidth, zForHeight);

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
        onSelect(idx);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    let smoothPos = scrollProgressRef.current * (items.length - 1);
    let lastReported = -1;
    const renderLoop = (dt: number) => {
      const targetPos = scrollProgressRef.current * (items.length - 1);
      smoothPos += (targetPos - smoothPos) * ease(0.16, dt);

      const nearest = Math.max(0, Math.min(items.length - 1, Math.round(smoothPos)));
      if (nearest !== lastReported) {
        lastReported = nearest;
        onActiveChange(nearest);
      }

      const t = performance.now() * 0.001;
      meshes.forEach((mesh, idx) => {
        // Left-to-right movement: upcoming cards wait on the left (-x) and glide right as scroll increases
        const worldX = (smoothPos - idx) * stride;
        mesh.position.x = worldX;
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uCardX.value = worldX;
        mat.uniforms.uTime.value = t;
        mat.uniforms.uDim.value = Math.max(0.75, 1.0 - Math.abs(idx - smoothPos) * 0.1);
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
  }, [items, scrollProgressRef, onActiveChange, onSelect]);

  return (
    <div ref={containerRef} className="about-why-webgl-wrap">
      <div ref={crosshairRef} className="process-webgl-crosshairs about-why-crosshair-box" aria-hidden="true">
        <span className="ch ch-tl">+</span>
        <span className="ch ch-tr">+</span>
        <span className="ch ch-bl">+</span>
        <span className="ch ch-br">+</span>
      </div>
    </div>
  );
}
