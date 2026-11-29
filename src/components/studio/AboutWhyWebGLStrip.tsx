import { useEffect, useRef } from 'react';
import * as THREE from 'three';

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

function createWhyCardTexture(item: WhyMeCardItem): THREE.CanvasTexture {
  const w = 1024;
  const h = 620;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Crisp warm alabaster card palette complementing #F2EFE7 paper, #8B004A burgundy & #0C1E29 ink
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.6, '#FAF6EE');
  grad.addColorStop(1, '#F1E9DA');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-right warm burgundy radial tint
  const rad = ctx.createRadialGradient(w * 0.88, h * 0.12, 10, w * 0.88, h * 0.12, 360);
  rad.addColorStop(0, 'rgba(139, 0, 74, 0.06)');
  rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Outer hairline border
  ctx.strokeStyle = 'rgba(12, 30, 41, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  // Solid burgundy step number pill (#8B004A with crisp #FFFFFF text)
  ctx.fillStyle = '#8B004A';
  ctx.beginPath();
  ctx.roundRect(56, 54, 86, 46, 12);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.num, 99, 77);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Top-right tag label
  ctx.fillStyle = '#8B004A';
  ctx.font = '700 19px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(item.tag.toUpperCase(), w - 56, 84);
  ctx.textAlign = 'left';

  // Main headline (#0C1E29)
  ctx.fillStyle = '#0C1E29';
  ctx.font = '700 46px "Space Grotesk", system-ui, -apple-system, sans-serif';
  const afterTitleY = wrapText(ctx, item.title, 56, 204, w - 112, 56);

  // Body description (#3A2B32) with clean breathing room below headline
  ctx.fillStyle = '#3A2B32';
  ctx.font = '400 29px "Space Grotesk", system-ui, -apple-system, sans-serif';
  wrapText(ctx, item.text, 56, afterTitleY + 38, w - 112, 44);

  // Bottom divider & proof row
  ctx.strokeStyle = 'rgba(12, 30, 41, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, h - 98);
  ctx.lineTo(w - 56, h - 98);
  ctx.stroke();

  ctx.fillStyle = 'rgba(12, 30, 41, 0.56)';
  ctx.font = '700 17px "JetBrains Mono", "Courier New", monospace';
  ctx.fillText('STACK & FOCUS', 56, h - 50);

  ctx.fillStyle = '#0C1E29';
  ctx.font = '600 22px "Space Grotesk", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(item.proof, w - 56, h - 48);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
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
  uniform float uAberration;
  uniform float uDim;
  varying vec2 vUv;
  varying float vWorldX;

  void main() {
    float edge = clamp((abs(vWorldX) - 3.2) * 0.35, 0.0, 1.0);
    float shift = edge * edge * uAberration;

    float r = texture2D(uMap, vec2(clamp(vUv.x + shift, 0.0, 1.0), vUv.y)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, vec2(clamp(vUv.x - shift, 0.0, 1.0), vUv.y)).b;

    vec3 col = vec3(r, g, b) * uDim;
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cardWidth = 3.35;
    const cardHeight = 2.03;
    const gap = 0.24;
    const stride = cardWidth + gap;

    const geometry = new THREE.PlaneGeometry(cardWidth, cardHeight, 32, 18);
    const textures = items.map((item) => {
      const tex = createWhyCardTexture(item);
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
          uAberration: { value: 0.005 },
          uDim: { value: 1.0 },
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
    let rafId = 0;

    const renderLoop = () => {
      const targetPos = scrollProgressRef.current * (items.length - 1);
      smoothPos += (targetPos - smoothPos) * 0.14;

      const nearest = Math.max(0, Math.min(items.length - 1, Math.round(smoothPos)));
      if (nearest !== lastReported) {
        lastReported = nearest;
        onActiveChange(nearest);
      }

      meshes.forEach((mesh, idx) => {
        // Left-to-right movement: upcoming cards wait on the left (-x) and glide right as scroll increases
        const worldX = (smoothPos - idx) * stride;
        mesh.position.x = worldX;
        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uCardX.value = worldX;
        mat.uniforms.uDim.value = Math.max(0.75, 1.0 - Math.abs(idx - smoothPos) * 0.1);
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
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
