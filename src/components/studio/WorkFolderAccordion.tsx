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
    subtitle: "A secure web app that turns an enterprise client's messy monthly ERP spreadsheets into one trusted view of aging stock, supplier risk and provisions, with executive reports in one click.",
    storyBeats: [
      { stage: "01 · The problem", text: "Finance teams merged inconsistent ERP exports by hand each month, with no single view of aging stock" },
      { stage: "02 · What I built", text: "A Next.js app that cleans any workbook in the browser, recovers missing suppliers and applies clear aging rules" },
      { stage: "03 · What it achieved", text: "Organization, supplier, division and item views in one place, with saved monthly datasets to reopen anytime" },
      { stage: "04 · The impact", text: "Month-end review moved from spreadsheet merging to one governed source, exported to Excel, PDF or PowerPoint" },
    ],
    chapterMeta: "Enterprise client · Next.js · SheetJS · Firebase",
  },
  {
    id: 'mission-03',
    number: '02',
    tabLabel: 'Project 02 →',
    slot: 0.08,
    tone: 'terracotta',
    title: 'Quarterly Inventory Reconciliation',
    discipline: 'Audit Reconciliation & Reporting',
    subtitle: "An audit portal that reconciles quarterly stock-take counts against ERP records, traces every discrepancy to evidence and produces signed-off audit packs.",
    storyBeats: [
      { stage: "01 · The problem", text: "Auditors matched physical counts to ERP tabs by hand, which was slow, error-prone and hard to sign off" },
      { stage: "02 · What I built", text: "A guided upload, validate, analyse and report workflow running deterministic reconciliation rules" },
      { stage: "03 · What it achieved", text: "Shortages and excess stock linked to evidence, investigation views and a formal three-step review" },
      { stage: "04 · The impact", text: "One calculated model now produces the PDF report, editable PowerPoint and Excel workbook together" },
    ],
    chapterMeta: "Enterprise client · Next.js · Excel automation · Audit workflow",
  },
  {
    id: 'mission-02',
    number: '03',
    tabLabel: 'Project 03 →',
    slot: 0.74,
    tone: 'lilac',
    title: 'CareerAI Workflow Platform',
    discipline: 'AI Application & Product Engineering',
    subtitle: "An AI career assistant that tailors a resume to a specific job, scores it against ATS filters, writes a matching cover letter and suggests live job openings.",
    storyBeats: [
      { stage: "01 · The problem", text: "Job seekers rewrote resumes for every role without knowing which keywords ATS filters were missing" },
      { stage: "02 · What I built", text: "A Next.js platform that pairs each resume with the job description in structured Gemini Flash prompts" },
      { stage: "03 · What it achieved", text: "ATS scoring, keyword-gap analysis, tailored resumes and cover letters in one guided flow" },
      { stage: "04 · The impact", text: "Faster, more consistent applications plus live job discovery, on a multi-user base with sign-in and billing" },
    ],
    chapterMeta: "Product build · Next.js · Gemini Flash · Firebase",
  },
  {
    id: 'mission-04',
    number: '04',
    tabLabel: 'Project 04 →',
    slot: 0.28,
    tone: 'ink',
    title: "Men's Apparel Store System",
    discipline: 'Store Architecture & Product Systems',
    subtitle: "A mobile-first online store for a new men's clothing label, designed to answer every shopper's doubts about fit, fabric and returns before checkout.",
    storyBeats: [
      { stage: "01 · The problem", text: "First-time shoppers left without buying because they were unsure about sizing, fabric quality and exchanges" },
      { stage: "02 · What I built", text: "A store with centimetre size charts, model fit notes, GSM fabric weights and a 'Shop your size' filter" },
      { stage: "03 · What it achieved", text: "30+ products live with UPI, card and Cash on Delivery checkout, plus 14 trust and policy pages" },
      { stage: "04 · The impact", text: "A launch-ready brand that can ship nationwide and earns trust before the first order" },
    ],
    chapterMeta: "Apparel label · Mobile-first store · UPI & COD checkout",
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
