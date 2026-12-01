import { useEffect, useRef, useState } from 'react';
import { getTopoTextures } from './topoTexture';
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
}

export function WorkFolderAccordion({ onOpenCase }: WorkFolderAccordionProps) {
  const [activeId, setActiveId] = useState<ProjectId | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const folders = stage.querySelectorAll<HTMLElement>('.ftp-folder');
    const textures = getTopoTextures(Array.from(folders, (_, idx) => idx));
    folders.forEach((folder, idx) => folder.style.setProperty('--topo-bg', `url("${textures[idx]}")`));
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
    </div>
  );
}
