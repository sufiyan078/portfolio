import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aTiltX;
  attribute float aTiltZ;
  attribute float aYOffset;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vDepth;
  varying float vSeed;
  varying vec2 vSmokeDir;

  vec3 orbitPos(float theta, float radius, float yOff, float tiltX, float tiltZ) {
    vec3 p = vec3(
      cos(theta) * radius * 1.32,
      yOff + sin(theta * 2.0 + radius) * 0.14,
      sin(theta) * radius * 0.82
    );
    float cx = cos(tiltX), sx = sin(tiltX);
    vec3 p1 = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
    float cz = cos(tiltZ), sz = sin(tiltZ);
    return vec3(p1.x * cz - p1.y * sz, p1.x * sz + p1.y * cz, p1.z);
  }

  void main() {
    vColor = aColor;
    vSeed = fract(aRadius * 1.73 + aAngle);

    float theta = aAngle + uTime * aSpeed;
    vec3 pos = orbitPos(theta, aRadius, aYOffset, aTiltX, aTiltZ);
    vec3 nextPos = orbitPos(theta + 0.04, aRadius, aYOffset, aTiltX, aTiltZ);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec4 mvNext = modelViewMatrix * vec4(nextPos, 1.0);
    vec2 screenVel = (mvNext.xy - mvPosition.xy);
    float velLen = length(screenVel);
    vSmokeDir = velLen > 0.0001 ? normalize(vec2(screenVel.x, -screenVel.y)) : vec2(1.0, 0.0);

    vDepth = clamp((-mvPosition.z - 2.2) / 7.5, 0.0, 1.0);

    // Extra sprite margin (3.0x) so each sphere has room for a clear curling smoke tail
    gl_PointSize = aSize * 3.0 * uPixelRatio * (4.4 / max(1.2, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vColor;
  varying float vDepth;
  varying float vSeed;
  varying vec2 vSmokeDir;

  // Classic FLIR / infrared thermal gradient across each 3D sphere
  vec3 thermalRamp(float t) {
    vec3 c0 = vec3(0.08, 0.04, 0.28); // Cool deep indigo
    vec3 c1 = vec3(0.10, 0.34, 0.88); // Cool cobalt blue
    vec3 c2 = vec3(0.78, 0.14, 0.46); // Mid magenta-crimson
    vec3 c3 = vec3(0.99, 0.48, 0.10); // Warm fiery orange
    vec3 c4 = vec3(1.00, 0.94, 0.62); // Incandescent yellow-white hot spot

    vec3 col = mix(c0, c1, smoothstep(0.0, 0.26, t));
    col = mix(col, c2, smoothstep(0.24, 0.54, t));
    col = mix(col, c3, smoothstep(0.52, 0.80, t));
    col = mix(col, c4, smoothstep(0.78, 1.00, t));
    return col;
  }

  void main() {
    vec2 rawP = gl_PointCoord * 2.0 - 1.0;
    float outerR2 = dot(rawP, rawP);
    if (outerR2 > 1.0) discard;

    // Elongated curling smoke plume trailing behind each sphere along -vSmokeDir
    vec2 trailAxis = -vSmokeDir;
    vec2 perpAxis = vec2(-trailAxis.y, trailAxis.x);
    float along = dot(rawP, trailAxis);
    float perp = dot(rawP, perpAxis);

    // Subtle sinusoidal curl along the smoke tail
    float curl = sin(along * 9.0 - uTime * 4.2 + vSeed * 18.0) * (0.12 * max(0.0, along + 0.1));
    float perpDist = perp + curl;

    float tailMask = smoothstep(-0.18, 0.15, along) * (1.0 - smoothstep(0.25, 0.96, along));
    float widthSigma = mix(0.20, 0.36, clamp(along, 0.0, 1.0));
    float radialSmoke = exp(-(perpDist * perpDist) / (widthSigma * widthSigma));
    float wispBreakup = 0.65 + 0.35 * sin(along * 14.0 - uTime * 5.0 + vSeed * 25.0);

    float smokeAlpha = tailMask * radialSmoke * wispBreakup * 0.56 * mix(1.0, 0.45, vDepth);
    vec3 smokeCol = mix(vec3(0.98, 0.48, 0.22), vec3(0.32, 0.46, 0.92), clamp(along * 1.15, 0.0, 1.0));

    // Crisp 3D thermal sphere core inside inner 34% of sprite (same visual sphere size)
    vec2 sp = rawP / 0.34;
    float r2 = dot(sp, sp);
    float sphereAlpha = 1.0 - smoothstep(0.84, 1.0, r2);

    vec3 col = smokeCol;
    float alpha = smokeAlpha;

    if (r2 < 1.0) {
      float z = sqrt(max(0.0, 1.0 - r2));
      vec3 N = normalize(vec3(sp.x, -sp.y, z));

      vec3 heatLight = normalize(vec3(-0.62, 0.70, 0.55));
      float diff = max(dot(N, heatLight), 0.0);
      float spec = pow(max(dot(N, normalize(heatLight + vec3(0.0, 0.0, 1.0))), 0.0), 16.0);
      float fresnel = pow(1.0 - z, 1.8);

      float tempOffset = (vColor.r - 0.5) * 0.22;
      float heat = clamp(0.18 + diff * 0.62 + spec * 0.36 - fresnel * 0.14 + tempOffset, 0.0, 1.0);

      vec3 sphereCol = thermalRamp(heat);
      sphereCol += vec3(0.12, 0.48, 0.92) * fresnel * 0.28;
      sphereCol *= mix(1.0, 0.42, vDepth);

      col = mix(smokeCol, sphereCol, sphereAlpha);
      alpha = max(smokeAlpha, sphereAlpha * 0.9);
    }

    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function PreloaderParticles3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    // Concentric 3D orbital shells spanning the entire pre-load screen around the wordmark
    const count = 760;
    const dummyPositions = new Float32Array(count * 3);
    const radii = new Float32Array(count);
    const angles = new Float32Array(count);
    const speeds = new Float32Array(count);
    const tiltsX = new Float32Array(count);
    const tiltsZ = new Float32Array(count);
    const yOffsets = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#3B475C'),
      new THREE.Color('#5A82C8'),
      new THREE.Color('#B84A6E'),
      new THREE.Color('#FAAE62'),
      new THREE.Color('#8EC5C8'),
    ];

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const radius = 1.35 + Math.pow(t, 0.72) * 5.05 + Math.sin(i * 1.9) * 0.18;
      const angle = (i * 2.399963) % (Math.PI * 2);
      const speed = 0.22 + (1.0 - t) * 0.16;

      const band = i % 3;
      const tiltX = band === 0 ? 0.34 : band === 1 ? -0.42 : 0.18;
      const tiltZ = band === 0 ? -0.18 : band === 1 ? 0.28 : 0.06;
      const yOffset = Math.sin(i * 3.17) * 0.45;

      radii[i] = radius;
      angles[i] = angle;
      speeds[i] = speed;
      tiltsX[i] = tiltX;
      tiltsZ[i] = tiltZ;
      yOffsets[i] = yOffset;

      const pIdx = i % palette.length;
      const col = palette[pIdx];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = 10.5 + ((i * 5) % 8);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(dummyPositions, 3));
    geometry.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    geometry.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aTiltX', new THREE.BufferAttribute(tiltsX, 1));
    geometry.setAttribute('aTiltZ', new THREE.BufferAttribute(tiltsZ, 1));
    geometry.setAttribute('aYOffset', new THREE.BufferAttribute(yOffsets, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
      },
      transparent: true,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    const onResize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.position.z = w < 760 ? 7.2 : 6.0;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    const startTime = performance.now();
    let rafId = 0;

    const animate = () => {
      material.uniforms.uTime.value = (performance.now() - startTime) * 0.001;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="intro-loader-particles" aria-hidden="true" />;
}
