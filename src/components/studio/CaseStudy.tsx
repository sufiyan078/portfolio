import { ArrowGlyph } from './ArrowGlyph';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS } from '../../data/projects';
import { useModalLayer } from '../../hooks/useModalLayer';
import { ProjectVisual } from './ProjectVisual';
import { MonthlyProductTour } from './MonthlyInterface';
import { QuarterlyProductTour } from './QuarterlyInterface';
import { projectPresentation, type ProjectId } from './projectPresentation';
import { TechIconsRow } from './TechIconsRow';
import './case-study-adjustments.css';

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

export default function CaseStudy({ id, onClose, onContact }: { id: ProjectId; onClose: () => void; onContact: () => void }) {
  const project = PROJECTS.find(item => item.id === id)!;
  const presentation = projectPresentation[id];
  const storyArc = STORY_ARCS[id];
  const modal = useRef<HTMLDivElement>(null);
  const [openChallenge, setOpenChallenge] = useState<string | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  useModalLayer(true, modal);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if(event.key==='Escape') onClose(); };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[onClose]);
  useEffect(() => {
    const el = modal.current;
    if (!el) return;
    const onScroll = () => {
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      setReadProgress(Math.min(1, Math.max(0, el.scrollTop / max)));
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [id]);
  return createPortal(<div className={`case-study theme-${presentation.theme}`} ref={modal} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="case-title" data-story-scroll-root>
    <header className="case-nav"><button onClick={onClose}>← Back to selected work</button><span>SUFIYAN AHMED / PROJECT STORY</span><button onClick={onContact} className="case-nav-discuss">Discuss a similar project <ArrowGlyph/></button><span className="case-read-progress" style={{ transform: `scaleX(${readProgress})` }} aria-hidden="true" /></header>
    <div className="case-intro section-pad"><span className="eyebrow">{presentation.client} / {project.status === 'COMPLETED' ? 'COMPLETED' : 'IN DEVELOPMENT'}</span><h1 id="case-title">{presentation.title}</h1><p>{project.title}</p><TechIconsRow items={project.technologyLoadout} /></div>
    <ProjectVisual id={id}/>
    <section className="case-story-arc section-pad" aria-label="Story overview">
      <div className="case-story-arc-grid">
        {storyArc.map((beat, idx) => (
          <article key={beat.chapter} className="case-story-card" style={{ '--story-idx': idx } as React.CSSProperties}>
            <span className="eyebrow">{String(idx + 1).padStart(2, '0')} · {beat.chapter}</span>
            <h3>{beat.title}</h3>
            <p>{beat.summary}</p>
          </article>
        ))}
      </div>
    </section>
    <section className="case-context section-pad"><div><span className="eyebrow">CHAPTER I / THE FRICTION</span><h2>{presentation.principle}</h2></div><div><p className="case-lead">{project.businessProblem}</p><h3>Context</h3><p>{project.description}</p><h3>The approach</h3><p>{presentation.approach}</p></div></section>
    {id === 'mission-01' && <MonthlyProductTour/>}
    {id === 'mission-03' && <QuarterlyProductTour/>}
    <section className="case-details section-pad"><div className="section-heading"><span className="eyebrow">CHAPTER II / THE CRAFT</span><h2>The work beneath<br/>the interface.</h2></div>{project.challenges.map((challenge,i)=>{
      const isOpen = openChallenge === challenge.issue;
      return (
        <details
          key={challenge.issue}
          name="case-challenges"
          open={isOpen}
          onToggle={e => {
            const isNowOpen = (e.currentTarget as HTMLDetailsElement).open;
            if (isNowOpen) setOpenChallenge(challenge.issue);
            else if (openChallenge === challenge.issue) setOpenChallenge(null);
          }}
        >
          <summary
            onClick={e => {
              e.preventDefault();
              setOpenChallenge(current => current === challenge.issue ? null : challenge.issue);
            }}
          >
            <span>0{i+1}</span>{challenge.issue}<b aria-hidden="true">+</b>
          </summary>
          <div>
            <h3>Investigation</h3>
            <p>{challenge.investigation}</p>
            <h3>Implementation</h3>
            <p>{challenge.solution}</p>
          </div>
        </details>
      );
    })}</section>
    <section className="case-results section-pad"><span className="eyebrow">CHAPTER III / THE RESOLUTION</span><h2>{project.preview.headline}</h2><div className="case-metrics">{project.metrics.map(metric=><div key={metric.caption}><strong>{metric.number}</strong><span>{metric.caption}</span></div>)}</div><ul>{project.outcome.map(outcome=><li key={outcome}>{outcome}</li>)}</ul><details><summary>Full functionality & lessons learned <span>+</span></summary><div className="case-features"><div><h3>Functionality</h3><ul>{project.features.map(feature=><li key={feature}>{feature}</li>)}</ul></div><div><h3>What this project taught me</h3>{project.lessonsLearned.map(lesson=><p key={lesson}>{lesson}</p>)}</div></div></details>{project.liveUrl&&<a className="button case-live-button" href={project.liveUrl} target="_blank" rel="noreferrer">View live project <span><ArrowGlyph/></span></a>}{project.githubUrl&&<a className="text-link" href={project.githubUrl} target="_blank" rel="noreferrer">View source <ArrowGlyph/></a>}</section>
    <footer className="case-footer section-pad"><span className="eyebrow">FROM THIS SYSTEM TO YOURS</span><h2>Working through<br/>a similar problem?</h2><button className="button case-footer-start-btn" onClick={onContact}>Start a conversation <span><ArrowGlyph/></span></button><button className="text-link" onClick={onClose}>Return to selected work</button></footer>
  </div>, document.body);
}


