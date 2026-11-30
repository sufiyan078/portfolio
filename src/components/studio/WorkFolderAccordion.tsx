import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ProjectId } from './projectPresentation';

interface FolderProject {
  id: ProjectId;
  number: string;
  tabLabel: string;
  slot: number;
  tone: 'green' | 'terracotta' | 'lilac' | 'ink';
  title: string;
  discipline: string;
  subtitle: string;
  bullets: string[];
  chapterMeta: string;
}

const FOLDER_PROJECTS: FolderProject[] = [
  {
    id: 'mission-01',
    number: '01',
    tabLabel: 'Project 01 →',
    slot: 0.58,
    tone: 'green',
    title: 'Monthly Inventory Visualization',
    discipline: 'Inventory Analytics & Executive BI',
    subtitle: 'From ERP exports to governed dataset history, aging analysis and executive reports.',
    bullets: ['ERP Normalization', 'Aging & Risk Rules', 'Governed Cloud History', 'Executive PDF & PPT Reports'],
    chapterMeta: 'Project 01 · Enterprise Client',
  },
  {
    id: 'mission-03',
    number: '02',
    tabLabel: 'Project 02 →',
    slot: 0.08,
    tone: 'terracotta',
    title: 'Quarterly Inventory Reconciliation',
    discipline: 'Audit Reconciliation & Reporting',
    subtitle: 'One model. Every report. Deterministic stock-count reconciliation, discrepancy audit and evidence.',
    bullets: ['Workbook Validation', 'Deterministic Model', 'Audit Trail & Evidence', 'Multi-Deliverable Generator'],
    chapterMeta: 'Project 02 · Enterprise Client',
  },
  {
    id: 'mission-02',
    number: '03',
    tabLabel: 'Project 03 →',
    slot: 0.74,
    tone: 'lilac',
    title: 'CareerAI Workflow Platform',
    discipline: 'AI Application & Product Engineering',
    subtitle: 'Better applications. Less repetition. Structured AI output for resume creation and ATS scoring.',
    bullets: ['Gemini Flash LLM', 'ATS Scoring & Keywords', 'Tailored Cover Letters', 'Streamed Generation'],
    chapterMeta: 'Project 03 · CareerAI',
  },
  {
    id: 'mission-04',
    number: '04',
    tabLabel: 'Project 04 →',
    slot: 0.28,
    tone: 'ink',
    title: "Men's Apparel Store System",
    discipline: 'Store Architecture & Product Systems',
    subtitle: 'Built around fit, fabric and trust. Transparent sizing, GSM details & frictionless Indian checkout.',
    bullets: ['Fit Confidence UI', 'Fabric & GSM Specs', 'Transparent Returns', 'UPI & COD Checkout'],
    chapterMeta: 'Project 04 · Apparel Label',
  },
];

interface WorkFolderAccordionProps {
  onOpenCase: (id: ProjectId) => void;
  onMinimize: () => void;
}

export function WorkFolderAccordion({ onOpenCase, onMinimize }: WorkFolderAccordionProps) {
  const [activeId, setActiveId] = useState<ProjectId | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const w = 1280;
    const h = 480;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: false });
    renderer.setSize(w, h, false);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uOffset: { value: new THREE.Vector2(2.1, 4.3) },
        uScale: { value: new THREE.Vector2(4.2, 1.7) },
        uBands: { value: 18.0 },
        uAngle: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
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
      `,
      depthTest: false,
      depthWrite: false,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const variants: Array<{ offset: [number, number]; scale: [number, number]; bands: number; angle: number }> = [
      { offset: [2.1, 4.3], scale: [4.2, 1.7], bands: 18.0, angle: 0.0 },
      { offset: [9.4, 1.8], scale: [3.6, 1.9], bands: 15.0, angle: 0.45 },
      { offset: [5.7, 8.6], scale: [4.8, 1.5], bands: 20.0, angle: -0.35 },
      { offset: [13.2, 6.1], scale: [3.3, 1.6], bands: 14.0, angle: 0.22 },
    ];

    const folders = stage.querySelectorAll<HTMLElement>('.ftp-folder');
    folders.forEach((folder, idx) => {
      const v = variants[idx % variants.length];
      material.uniforms.uOffset.value.set(v.offset[0], v.offset[1]);
      material.uniforms.uScale.value.set(v.scale[0], v.scale[1]);
      material.uniforms.uBands.value = v.bands;
      material.uniforms.uAngle.value = v.angle;
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      folder.style.setProperty('--topo-bg', `url("${dataUrl}")`);
    });

    geometry.dispose();
    material.dispose();
    renderer.dispose();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateClipPaths = () => {
      const folders = stage.querySelectorAll<HTMLElement>('.ftp-folder');
      for (const folder of folders) {
        const tab = folder.querySelector<HTMLElement>('.ftp-ftab');
        const body = folder.querySelector<HTMLElement>('.ftp-fbody');
        const topo = folder.querySelector<HTMLElement>('.ftp-topo-layer');
        if (!tab || !body || !topo) continue;

        const fw = folder.offsetWidth;
        const fh = folder.offsetHeight;
        const fRect = folder.getBoundingClientRect();
        const tRect = tab.getBoundingClientRect();
        const bRect = body.getBoundingClientRect();

        const tx1 = Math.max(0, tRect.left - fRect.left);
        const tx2 = Math.min(fw, tRect.right - fRect.left);
        const by = Math.max(0, bRect.top - fRect.top);
        const fr = 12;
        const br = 18;

        if (fw <= br * 2 || fh <= by + br || tx2 <= tx1 + fr * 2) continue;

        const d = [
          `M 0 ${by + br}`,
          `Q 0 ${by} ${br} ${by}`,
          `L ${Math.max(br, tx1 - fr)} ${by}`,
          `Q ${tx1} ${by} ${tx1} ${Math.max(0, by - fr)}`,
          `L ${tx1} ${fr}`,
          `Q ${tx1} 0 ${tx1 + fr} 0`,
          `L ${tx2 - fr} 0`,
          `Q ${tx2} 0 ${tx2} ${fr}`,
          `L ${tx2} ${Math.max(0, by - fr)}`,
          `Q ${tx2} ${by} ${Math.min(fw - br, tx2 + fr)} ${by}`,
          `L ${fw - br} ${by}`,
          `Q ${fw} ${by} ${fw} ${by + br}`,
          `L ${fw} ${fh - br}`,
          `Q ${fw} ${fh} ${fw - br} ${fh}`,
          `L ${br} ${fh}`,
          `Q 0 ${fh} 0 ${fh - br}`,
          'Z',
        ].join(' ');

        topo.style.clipPath = `path("${d}")`;
      }
    };

    const ro = new ResizeObserver(updateClipPaths);
    ro.observe(stage);
    updateClipPaths();
    window.addEventListener('resize', updateClipPaths, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateClipPaths);
    };
  }, [activeId]);

  const toggleProject = (id: ProjectId) => {
    setActiveId(current => (current === id ? null : id));
  };

  return (
    <div ref={stageRef} className="work-folder-stage" id="work-projects-list" aria-label="Selected Projects Accordion">
      <div className="ftp-band-list">
        {FOLDER_PROJECTS.map(project => {
          const isExpanded = activeId === project.id;
          return (
            <div
              key={project.id}
              className="ftp-folder ftp-band"
              data-open={isExpanded ? 'true' : 'false'}
              data-tone={project.tone}
              style={{ '--tx': project.slot } as React.CSSProperties}
              onClick={() => toggleProject(project.id)}
              role="button"
              tabIndex={0}
              aria-expanded={isExpanded}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleProject(project.id);
                }
              }}
            >
              <div className="ftp-topo-layer" aria-hidden="true" />
              <span className="ftp-tabshape ftp-ftab" aria-hidden="true">
                <span className="ftp-ftab-label">{project.tabLabel}</span>
              </span>

              <div className="ftp-fbody">
                {/* Collapsed View matching Template */}
                <div className="ftp-band-head">
                  <span className="ftp-band-n">{project.number}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className="ftp-band-t">{project.title}</span>
                  </span>
                </div>

                {/* Expanded View matching Image 3 */}
                <div className="folder-expanded-content">
                  <div className="folder-expanded-left">
                    <div className="folder-header-row">
                      <span className="ftp-band-n">{project.number}</span>
                      <div className="folder-title-wrap">
                        <h3 className="folder-expanded-title">{project.title}</h3>
                        <span className="folder-discipline">{project.discipline}</span>
                      </div>
                    </div>
                    <p className="folder-subtitle">{project.subtitle}</p>
                    <span className="folder-chapter-meta">{project.chapterMeta}</span>
                  </div>

                  <div className="folder-expanded-right">
                    <div className="folder-bullets-grid">
                      {project.bullets.map((bullet, idx) => (
                        <div
                          key={idx}
                          className="folder-bullet-item"
                          style={{ '--bullet-idx': idx } as React.CSSProperties}
                        >
                          <span className="folder-bullet-dot">○</span>
                          <span className="folder-bullet-text">{bullet}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="folder-explore-btn"
                      onClick={e => {
                        e.stopPropagation();
                        onOpenCase(project.id);
                      }}
                      aria-label={`Explore ${project.title}`}
                    >
                      Explore the system <span>↗</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="work-collapse-bottom">
        <button type="button" className="work-minimize-btn-large" onClick={onMinimize}>
          Minimize selected work <span>▲</span>
        </button>
      </div>
    </div>
  );
}
