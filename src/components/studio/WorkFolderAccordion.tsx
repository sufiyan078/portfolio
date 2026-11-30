import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ProjectId } from './projectPresentation';

interface StoryBeat {
  stage: string;
  text: string;
}

interface FolderProject {
  id: ProjectId;
  number: string;
  tabLabel: string;
  slot: number;
  tone: 'green' | 'terracotta' | 'lilac' | 'ink';
  title: string;
  discipline: string;
  subtitle: string;
  storyBeats: StoryBeat[];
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
    subtitle: 'Every month-end, finance teams were drowning in disconnected ERP spreadsheets—guessing which stock was aging and where capital was quietly trapped.',
    storyBeats: [
      { stage: '01 · Before', text: 'Irregular ERP exports with shifting headers & missing suppliers' },
      { stage: '02 · Turning Point', text: 'Two-pass SheetJS normalizer recovers schemas in the browser' },
      { stage: '03 · Craft', text: 'Explicit aging & risk rules wired to cascading org filters' },
      { stage: '04 · Impact', text: 'Governed cloud history & instant Excel, PDF, and PPT decks' },
    ],
    chapterMeta: 'Chapter 01 · Enterprise Client',
  },
  {
    id: 'mission-03',
    number: '02',
    tabLabel: 'Project 02 →',
    slot: 0.08,
    tone: 'terracotta',
    title: 'Quarterly Inventory Reconciliation',
    discipline: 'Audit Reconciliation & Reporting',
    subtitle: 'Quarterly physical stock-takes meant days of fragile VLOOKUPs, mismatched counts, and scrambling to assemble audit sign-off packs under deadline.',
    storyBeats: [
      { stage: '01 · Before', text: 'Manual stock-count matching risked missed shortages & excess' },
      { stage: '02 · Turning Point', text: 'One deterministic model profiles & validates every workbook' },
      { stage: '03 · Craft', text: 'Discrepancies linked to evidence & 3-tier audit sign-off' },
      { stage: '04 · Impact', text: 'PDF, editable PowerPoint, and Excel reports from one truth' },
    ],
    chapterMeta: 'Chapter 02 · Enterprise Client',
  },
  {
    id: 'mission-02',
    number: '03',
    tabLabel: 'Project 03 →',
    slot: 0.74,
    tone: 'lilac',
    title: 'CareerAI Workflow Platform',
    discipline: 'AI Application & Product Engineering',
    subtitle: 'Job seekers spent hours rewriting the same resume for every role—only to get filtered out by opaque ATS parsers or generic AI fluff.',
    storyBeats: [
      { stage: '01 · Before', text: 'Generic chat prompts hallucinated skills & missed ATS keywords' },
      { stage: '02 · Turning Point', text: 'Paired resume & job description in structured Gemini prompts' },
      { stage: '03 · Craft', text: 'Streamed ATS scoring, tailored resumes & cover letters' },
      { stage: '04 · Impact', text: 'Connected career platform with JSearch, auth & billing' },
    ],
    chapterMeta: 'Chapter 03 · CareerAI',
  },
  {
    id: 'mission-04',
    number: '04',
    tabLabel: 'Project 04 →',
    slot: 0.28,
    tone: 'ink',
    title: "Men's Apparel Store System",
    discipline: 'Store Architecture & Product Systems',
    subtitle: 'First-time apparel shoppers hesitate over three doubts: Will it fit? Is the fabric truly heavyweight? And how easy is it to exchange?',
    storyBeats: [
      { stage: '01 · Before', text: 'Generic store templates hid sizing specs & created checkout friction' },
      { stage: '02 · Turning Point', text: 'Built every section to answer buyer doubts before they ask' },
      { stage: '03 · Craft', text: 'Centimeter charts, 420 GSM specs & in-stock size filtering' },
      { stage: '04 · Impact', text: '30+ products, UPI & COD checkout, and 14 trust pages' },
    ],
    chapterMeta: 'Chapter 04 · Apparel Label',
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

    const updateMasks = () => {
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
        const fr = parseFloat(getComputedStyle(tab).getPropertyValue('--fr')) || 12;
        const br = parseFloat(getComputedStyle(folder).getPropertyValue('--br')) || 18;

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

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${fw}" height="${fh}" viewBox="0 0 ${fw} ${fh}"><path d="${d}" fill="#fff"/></svg>`;
        const maskUrl = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
        topo.style.maskImage = maskUrl;
        topo.style.webkitMaskImage = maskUrl;
        topo.style.maskSize = '100% 100%';
        topo.style.webkitMaskSize = '100% 100%';
        topo.style.maskRepeat = 'no-repeat';
        topo.style.webkitMaskRepeat = 'no-repeat';
      }
    };

    const ro = new ResizeObserver(updateMasks);
    ro.observe(stage);
    const folders = stage.querySelectorAll<HTMLElement>('.ftp-folder');
    for (const folder of folders) {
      ro.observe(folder);
    }
    updateMasks();
    const rafId = requestAnimationFrame(updateMasks);
    window.addEventListener('resize', updateMasks, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', updateMasks);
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
                    <div className="folder-bullets-grid folder-story-grid">
                      {project.storyBeats.map((beat, idx) => (
                        <div
                          key={beat.stage}
                          className="folder-bullet-item folder-story-beat"
                          style={{ '--bullet-idx': idx } as React.CSSProperties}
                        >
                          <span className="folder-story-stage">{beat.stage}</span>
                          <span className="folder-bullet-text">{beat.text}</span>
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
                      aria-label={`Read ${project.title} story`}
                    >
                      Read the full story <span>↗</span>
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
