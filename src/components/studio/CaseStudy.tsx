import { ArrowGlyph } from './ArrowGlyph';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS } from '../../data/projects';
import { useModalLayer } from '../../hooks/useModalLayer';
import { useScrollTimeline } from '../story/useScrollTimeline';
import { ProjectVisual } from './ProjectVisual';
import { MonthlyProductTour } from './MonthlyInterface';
import { QuarterlyProductTour } from './QuarterlyInterface';
import { CaseTransformation } from './CaseTransformation';
import { projectPresentation, type ProjectId } from './projectPresentation';
import { TechIconsRow } from './TechIconsRow';
import './case-study-adjustments.css';

function CaseSystem({ id }: { id: ProjectId }) {
  const stage = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const update = useCallback((progress: number, reduced: boolean) => {
    const host = stage.current; if (!host) return;
    const staticView = reduced;
    const active = staticView ? 4 : Math.min(4, Math.floor(progress * 5));
    setStep(current => current === active ? current : active);
    host.style.setProperty('--system-progress', String(staticView ? 1 : progress));
  }, []);
  useScrollTimeline(track, update);
  const captions = id === 'mission-02' ? [
    ['The inputs', 'Resume and job description establish the context.'], ['Structure', 'The prompt construction layer prepares a consistent request.'], ['Intelligence', 'Gemini Flash processes the request through the Gemini API.'], ['Application', 'Structured responses support ATS analysis, resume optimization and cover letters.'], ['The result', 'A connected career workflow, with JSearch, authentication, database and billing integration.'],
  ] : id === 'mission-01' ? [
    ['The inputs', 'Approved users upload multi-sheet ERP Excel workbooks or reopen cloud dataset history.'],
    ['Structure', 'SheetJS maps dynamic headers, normalizes records and recovers missing suppliers with a two-pass heuristic.'],
    ['Logic', 'Explicit inventory-aging and provision rules produce risk measures and diagnostic insights.'],
    ['Application', 'Cascading filters connect organization, supplier, division, item and provision perspectives.'],
    ['The result', 'Compressed Firestore dataset history and browser-generated Excel, PDF and PowerPoint reports.'],
  ] : id === 'mission-03' ? [
    ['The inputs', 'Authorized auditors upload multi-sheet physical stock-take and ERP workbooks.'],
    ['Structure', 'Header aliases, summary-sheet exclusion, supplier fallback and validation profiling prepare the records.'],
    ['Reconciliation', 'Deterministic rules identify count differences, shortages, excess stock, aging and provision exposure.'],
    ['Review', 'Dashboard investigation connects to cover design, evidence appendices and prepared, checked and approved sign-off.'],
    ['The result', 'Reviewed PDF, editable PowerPoint and Excel deliverables, with structured cloud audit records and historical archives.'],
  ] : [
    ['The buyer doubts', 'Online shoppers hesitate over fit accuracy, fabric quality, and exchange friction.'],
    ['Specification', 'Measured centimeter charts, model dimensions, and upfront GSM fabric weights answer questions before asking.'],
    ['Catalogue', 'Curated edits, occasion browsing, and "Shop your size" filters show only in-stock inventory.'],
    ['Indian checkout', 'UPI, cards, net banking, and Cash on Delivery, with free shipping over ₹1,999 to nudge online prepayment.'],
    ['The result', 'A complete, mobile-first store for 30+ products backed by 14 trust, policy, and compliance pages.'],
  ];
  return <div className="case-system-track" ref={track}><div className="case-system-stage" ref={stage}>
    <div className="case-system-caption">
      <span className="eyebrow">SYSTEM LENS / 0{step+1}</span>
      <div className="case-system-steps" aria-hidden="true">
        {captions.map((_, i) => (
          <span key={i} className={`case-system-step-bar${i <= step ? ' is-active' : ''}`} />
        ))}
      </div>
      <h3>{captions[step][0]}</h3>
      <p>{captions[step][1]}</p>
      <span className="scroll-instruction">Scroll to follow the system ↓</span>
    </div>
    <CaseTransformation id={id}/>
  </div></div>;
}

export default function CaseStudy({ id, onClose, onContact }: { id: ProjectId; onClose: () => void; onContact: () => void }) {
  const project = PROJECTS.find(item => item.id === id)!;
  const presentation = projectPresentation[id];
  const modal = useRef<HTMLDivElement>(null);
  const [openChallenge, setOpenChallenge] = useState<string | null>(null);
  useModalLayer(true, modal);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if(event.key==='Escape') onClose(); };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[onClose]);
  return createPortal(<div className={`case-study theme-${presentation.theme}`} ref={modal} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="case-title" data-story-scroll-root>
    <header className="case-nav"><button onClick={onClose}>← Back to selected work</button><span>SUFIYAN AHMED / CASE STUDY</span><button onClick={onContact} className="case-nav-discuss">Discuss a similar project <ArrowGlyph/></button></header>
    <div className="case-intro section-pad"><span className="eyebrow">{presentation.client} / {project.status === 'COMPLETED' ? 'COMPLETED' : 'IN DEVELOPMENT'}</span><h1 id="case-title">{presentation.title}</h1><p>{project.title}</p><TechIconsRow items={project.technologyLoadout} /></div>
    <ProjectVisual id={id}/>
    <section className="case-context section-pad"><div><span className="eyebrow">01 / THE PROBLEM</span><h2>{presentation.principle}</h2></div><div><p className="case-lead">{project.businessProblem}</p><h3>Context</h3><p>{project.description}</p><h3>The approach</h3><p>{presentation.approach}</p></div></section>
    {id === 'mission-01' && <MonthlyProductTour/>}
    {id === 'mission-03' && <QuarterlyProductTour/>}
    <section className="case-architecture section-pad"><div className="section-marker"><span className="section-pill">Architecture</span><span>FROM INPUT TO OUTCOME</span></div><CaseSystem id={id}/><details className="architecture-reference"><summary>Explore the complete architecture <span>+</span></summary><ol>{project.architecture.nodes.map((node,index)=><li key={node.name}><span>{String(index+1).padStart(2, '0')}</span><strong>{node.name}</strong><small>{node.type}</small></li>)}</ol><p>{project.architecture.description}</p></details></section>
    <section className="case-details section-pad"><div className="section-heading"><span className="eyebrow">03 / ENGINEERING DECISIONS</span><h2>The work beneath<br/>the interface.</h2></div>{project.challenges.map((challenge,i)=>{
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
    <section className="case-results section-pad"><span className="eyebrow">04 / OUTCOME</span><h2>{project.preview.headline}</h2><div className="case-metrics">{project.metrics.map(metric=><div key={metric.caption}><strong>{metric.number}</strong><span>{metric.caption}</span></div>)}</div><ul>{project.outcome.map(outcome=><li key={outcome}>{outcome}</li>)}</ul><details><summary>Full functionality & lessons learned <span>+</span></summary><div className="case-features"><div><h3>Functionality</h3><ul>{project.features.map(feature=><li key={feature}>{feature}</li>)}</ul></div><div><h3>What this project taught me</h3>{project.lessonsLearned.map(lesson=><p key={lesson}>{lesson}</p>)}</div></div></details>{project.liveUrl&&<a className="button case-live-button" href={project.liveUrl} target="_blank" rel="noreferrer">View live project <span><ArrowGlyph/></span></a>}{project.githubUrl&&<a className="text-link" href={project.githubUrl} target="_blank" rel="noreferrer">View source <ArrowGlyph/></a>}</section>
    <footer className="case-footer section-pad"><span className="eyebrow">FROM THIS SYSTEM TO YOURS</span><h2>Working through<br/>a similar problem?</h2><button className="button case-footer-start-btn" onClick={onContact}>Start a conversation <span><ArrowGlyph/></span></button><button className="text-link" onClick={onClose}>Return to selected work</button></footer>
  </div>, document.body);
}


