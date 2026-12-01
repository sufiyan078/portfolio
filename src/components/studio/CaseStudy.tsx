import { ArrowGlyph } from './ArrowGlyph';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS } from '../../data/projects';
import { useModalLayer } from '../../hooks/useModalLayer';
import { ProjectVisual } from './ProjectVisual';
import { MonthlyProductTour } from './MonthlyInterface';
import { QuarterlyProductTour } from './QuarterlyInterface';
import { projectPresentation, type ProjectId } from './projectPresentation';
import { TechIconsRow } from './TechIconsRow';
import { createScrollerSmoothScroll } from './smoothScroll';
import {
  ChapterOpener, Reveal, ScrubText, SplitText, StoryRootProvider, StoryStat, StoryTimeline,
  useActiveChapter, useScrollProgress, useSpotlight,
} from './storyMotion';
import './case-study-adjustments.css';
import './story-motion.css';

const STORY_ARCS: Record<ProjectId, Array<{ chapter: string; title: string; summary: string }>> = {
  'mission-01': [
    { chapter: 'Prologue', title: 'Month-end spreadsheet chaos', summary: 'Disconnected ERP exports with shifting columns and missing suppliers.' },
    { chapter: 'Turning Point', title: 'Browser-first normalization', summary: 'SheetJS maps dynamic headers and recovers suppliers in two passes.' },
    { chapter: 'The Craft', title: 'Governed risk intelligence', summary: 'Cascading filters connect aging rules to Firestore dataset history.' },
    { chapter: 'Resolution', title: 'One-click executive packs', summary: 'Excel, PDF, and PowerPoint decks generated straight from live data.' },
  ],
  'mission-03': [
    { chapter: 'Prologue', title: 'Fragile manual stock-takes', summary: 'Auditors spent days matching physical counts against ERP tabs by hand.' },
    { chapter: 'Turning Point', title: 'Deterministic reconciliation', summary: 'Summary sheets excluded and schemas validated before running audit rules.' },
    { chapter: 'The Craft', title: 'Built-in sign-off workflow', summary: 'Shortages and excess stock flow straight into evidence and 3-tier review.' },
    { chapter: 'Resolution', title: 'One model, three deliverables', summary: 'Reviewed PDF, editable PowerPoint, and Excel packs exported together.' },
  ],
  'mission-02': [
    { chapter: 'Prologue', title: 'Repetitive, blind applications', summary: 'Candidates rewrote resumes for hours without knowing what ATS flagged.' },
    { chapter: 'Turning Point', title: 'Context-paired AI prompts', summary: 'Resume and job description structured together for Gemini Flash.' },
    { chapter: 'The Craft', title: 'Streamed career tools', summary: 'ATS scoring, keyword matching, and tailored cover letters separated cleanly.' },
    { chapter: 'Resolution', title: 'End-to-end job workflow', summary: 'Live JSearch discovery paired with auth, history, and billing.' },
  ],
  'mission-04': [
    { chapter: 'Prologue', title: 'Three silent buyer doubts', summary: 'Shoppers hesitated over fit accuracy, fabric weight, and returns.' },
    { chapter: 'Turning Point', title: 'Answer doubts upfront', summary: 'Storefront rebuilt around radical transparency before adding to bag.' },
    { chapter: 'The Craft', title: 'Specs that build trust', summary: 'Centimeter charts, model height, 420 GSM badges, and in-stock sizing.' },
    { chapter: 'Resolution', title: 'Frictionless Indian checkout', summary: '30+ products backed by UPI, COD, ₹1,999 shipping nudge, and 14 policy pages.' },
  ],
};

type Chapter = { id: string; label: string };

/** Splits "The work beneath the interface." style headings across two lines. */
const twoLines = (text: string) => {
  const words = text.split(' ');
  if (words.length < 4) return [text];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
};

export default function CaseStudy({ id, onClose, onContact }: { id: ProjectId; onClose: () => void; onContact: () => void }) {
  const project = PROJECTS.find(item => item.id === id)!;
  const presentation = projectPresentation[id];
  const storyArc = STORY_ARCS[id];
  const hasTour = id === 'mission-01' || id === 'mission-03';
  const modal = useRef<HTMLDivElement>(null);
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const [openChallenge, setOpenChallenge] = useState<string | null>(null);
  const progressBar = useRef<HTMLSpanElement>(null);
  useModalLayer(true, modal);
  // The dialog scrolls on its own, so it gets its own inertial smooth scroll.
  useEffect(() => {
    if (!rootEl) return;
    const lenis = createScrollerSmoothScroll(rootEl);
    return () => lenis.destroy();
  }, [rootEl]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if(event.key==='Escape') onClose(); };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[onClose]);
  useEffect(() => {
    const el = modal.current;
    if (!el) return;
    // Write the bar's transform directly: a React state update here re-rendered
    // the entire case study on every scroll event.
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      const p = Math.min(1, Math.max(0, el.scrollTop / max));
      if (progressBar.current) progressBar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, [id]);

  const chapters: Chapter[] = [
    { id: 'prologue', label: 'Prologue' },
    { id: 'friction', label: 'I · The friction' },
    ...(hasTour ? [{ id: 'product', label: 'The product' }] : []),
    { id: 'craft', label: 'II · The craft' },
    { id: 'resolution', label: 'III · The resolution' },
    { id: 'epilogue', label: 'Epilogue' },
  ];

  return createPortal(<div
    className={`case-study theme-${presentation.theme}`}
    ref={node => { modal.current = node; setRootEl(node); }}
    tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="case-title" data-story-scroll-root data-lenis-prevent
  >
    <StoryRootProvider el={rootEl}>
      <header className="case-nav">
        <button onClick={onClose}>← Back to selected work</button>
        <ChapterIndicator chapters={chapters} />
        <button onClick={onContact} className="case-nav-discuss story-cta-shine">Discuss a similar project <span className="case-nav-arrow"><ArrowGlyph/></span></button>
        <span className="case-read-progress" ref={progressBar} style={{ transform: 'scaleX(0)' }} aria-hidden="true" />
      </header>

      {/* Prologue: title, cast of technologies, hero visual and the four story beats */}
      <div className="case-intro section-pad" data-chapter="prologue">
        <Reveal as="span" variant="blur" className="eyebrow story-shiny">{presentation.client} / {project.status === 'COMPLETED' ? 'COMPLETED' : 'IN DEVELOPMENT'}</Reveal>
        <SplitText as="h1" id="case-title" text={presentation.title} variant="rise" delay={150} />
        <Reveal as="p" variant="blur" delay={450}>{project.title}</Reveal>
        <Reveal className="story-icons"><TechIconsRow items={project.technologyLoadout} /></Reveal>
      </div>
      <HeroVisual id={id} />
      <section className="case-story-arc section-pad" aria-label="Story overview">
        <StoryTimeline beats={storyArc} />
      </section>

      {/* Chapter I: the problem, read word by word */}
      <ChapterOpener numeral="I" label="Chapter one" title="The friction" />
      <section className="case-context section-pad" data-chapter="friction">
        <div>
          <Reveal as="span" variant="left" className="eyebrow">CHAPTER I / THE FRICTION</Reveal>
          <SplitText as="h2" lines={twoLines(presentation.principle)} variant="blur" accentLast />
        </div>
        <div>
          <ScrubText className="case-lead" text={project.businessProblem} />
          <Reveal stagger>
            <h3>Context</h3>
            <p>{project.description}</p>
            <h3>The approach</h3>
            <p>{presentation.approach}</p>
          </Reveal>
        </div>
      </section>

      {hasTour && (
        <Reveal variant="up" data-chapter="product">
          {id === 'mission-01' ? <MonthlyProductTour/> : <QuarterlyProductTour/>}
        </Reveal>
      )}

      {/* Chapter II: the engineering problems, as spotlight cards */}
      <ChapterOpener numeral="II" label="Chapter two" title="The craft" />
      <section className="case-details section-pad" data-chapter="craft">
        <div className="section-heading">
          <Reveal as="span" variant="left" className="eyebrow">CHAPTER II / THE CRAFT</Reveal>
          <SplitText as="h2" lines={['The work beneath', 'the interface.']} variant="rise" accentLast />
        </div>
        <Reveal stagger>
          {project.challenges.map((challenge, i) => (
            <ChallengeCard
              key={challenge.issue}
              index={i}
              challenge={challenge}
              open={openChallenge === challenge.issue}
              onToggle={() => setOpenChallenge(current => current === challenge.issue ? null : challenge.issue)}
            />
          ))}
        </Reveal>
      </section>

      {/* Chapter III: results that count up, outcomes that check off */}
      <ChapterOpener numeral="III" label="Chapter three" title="The resolution" />
      <section className="case-results section-pad" data-chapter="resolution">
        <Reveal as="span" variant="left" className="eyebrow">CHAPTER III / THE RESOLUTION</Reveal>
        <SplitText as="h2" text={project.preview.headline} variant="blur" />
        <Reveal stagger className="case-metrics">
          {project.metrics.map(metric => (
            <div key={metric.caption}><strong><StoryStat value={metric.number} /></strong><span>{metric.caption}</span></div>
          ))}
        </Reveal>
        <Reveal as="ul" stagger className="story-outcomes">
          {project.outcome.map(outcome => (
            <li key={outcome}>
              <svg className="story-check" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="M5.5 10.5l3 3 6-7"/></svg>
              <span>{outcome}</span>
            </li>
          ))}
        </Reveal>
        <Reveal variant="up">
          <details><summary>Full functionality & lessons learned <span>+</span></summary><div className="case-features"><div><h3>Functionality</h3><ul>{project.features.map(feature=><li key={feature}>{feature}</li>)}</ul></div><div><h3>What this project taught me</h3>{project.lessonsLearned.map(lesson=><p key={lesson}>{lesson}</p>)}</div></div></details>
        </Reveal>
        {project.githubUrl&&<a className="text-link" href={project.githubUrl} target="_blank" rel="noreferrer">View source <ArrowGlyph/></a>}
      </section>

      {/* Epilogue: a deep-colour curtain and the invitation */}
      <Reveal as="footer" variant="clip" className="case-footer section-pad story-curtain" data-chapter="epilogue">
        <span className="eyebrow">FROM THIS SYSTEM TO YOURS</span>
        <SplitText as="h2" lines={['Working through', 'a similar problem?']} variant="rise" delay={250} />
        <button className="button case-footer-start-btn story-cta-shine" onClick={onContact}>Start a conversation <span><ArrowGlyph/></span></button>
        <button className="text-link" onClick={onClose}>Return to selected work</button>
      </Reveal>
    </StoryRootProvider>
  </div>, document.body);
}

/** Centre of the nav: the chapter you're reading, plus dots to jump between chapters. */
function ChapterIndicator({ chapters }: { chapters: Chapter[] }) {
  const active = useActiveChapter(chapters.map(c => c.id));
  const current = chapters.find(c => c.id === active) ?? chapters[0];
  const jump = (chapterId: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    document.querySelector(`[data-chapter="${chapterId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <span className="case-nav-chapter">
      <span className="case-nav-chapter-label" key={current.id} aria-live="polite">{current.label}</span>
      <span className="case-nav-dots">
        {chapters.map(c => (
          <a key={c.id} href={`#chapter-${c.id}`} onClick={jump(c.id)} className={c.id === current.id ? 'is-active' : ''} aria-label={`Jump to ${c.label}`} aria-current={c.id === current.id ? 'step' : undefined} />
        ))}
      </span>
    </span>
  );
}

/** Hero visual: clip-path reveal, then a gentle parallax while it scrolls away. */
function HeroVisual({ id }: { id: ProjectId }) {
  // Zoom-out runs from the visual's position on load until it nears the top,
  // so it plays in full on phones, tablets and desktops alike.
  const ref = useScrollProgress<HTMLDivElement>(1, 0.15, undefined, { fromInitial: true });
  return (
    <Reveal variant="clip" delay={300}>
      <div ref={ref} className="story-visual"><ProjectVisual id={id} /></div>
    </Reveal>
  );
}

function ChallengeCard({ challenge, index, open, onToggle }: {
  challenge: { issue: string; investigation: string; solution: string };
  index: number; open: boolean; onToggle: () => void;
}) {
  const ref = useSpotlight<HTMLDetailsElement>();
  return (
    <details ref={ref} className="story-spot" name="case-challenges" open={open} style={{ '--card': index } as CSSProperties}>
      <summary onClick={e => { e.preventDefault(); onToggle(); }}>
        <span>0{index + 1}</span>{challenge.issue}<b aria-hidden="true">+</b>
      </summary>
      <div>
        <h3>Investigation</h3>
        <p>{challenge.investigation}</p>
        <h3>Implementation</h3>
        <p>{challenge.solution}</p>
      </div>
    </details>
  );
}
