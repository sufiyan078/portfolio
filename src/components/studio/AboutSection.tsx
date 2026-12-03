import { useEffect, useState, useRef, useCallback, type PointerEvent } from 'react';
import { PLAYER_PROFILE } from '../../data/player';
import { INVENTORY_CATEGORIES } from '../../data/inventory';
import { ArrowGlyph } from './ArrowGlyph';
import { TechIconsRow } from './TechIconsRow';
import { AboutWhyWebGLStrip, type WhyMeCardItem } from './AboutWhyWebGLStrip';
import { AboutDesktopLiquidMetal } from './AboutDesktopLiquidMetal';
import { FluidPortraitReveal } from './FluidPortraitReveal';

const WHY_ME_PILLARS: WhyMeCardItem[] = [
  {
    num: '01',
    tag: 'Full-Stack Ownership',
    title: 'One engineer from UI to database.',
    text: 'I design and build the React interface, backend APIs, and SQL or Firebase schema together—no handoff gaps between teams.',
    proof: 'React · Next.js · Node',
  },
  {
    num: '02',
    tag: 'Data & Reporting',
    title: 'Turn messy sheets into live clarity.',
    text: 'Excel ingestion, Python pipelines, and interactive dashboards built so teams see real numbers without manual work.',
    proof: 'Python · Power BI · SheetJS',
  },
  {
    num: '03',
    tag: 'Practical AI',
    title: 'AI wired into real workflows.',
    text: 'Custom Gemini and LLM tools with clear input guardrails and structured outputs people actually use.',
    proof: 'Gemini · Prompt Flows · RAG',
  },
  {
    num: '04',
    tag: 'Automation',
    title: 'Eliminate repetitive manual steps.',
    text: 'Connected APIs, webhooks, and scheduled scripts that move data reliably between your tools.',
    proof: 'n8n · Apps Script · APIs',
  },
  {
    num: '05',
    tag: 'Product Mindset',
    title: 'Built for the people using it.',
    text: 'Every screen is designed around real operational constraints so non-technical teams can move faster.',
    proof: 'TypeScript · Accessible UI',
  },
  {
    num: '06',
    tag: 'Direct Partner',
    title: 'Talk straight to the builder.',
    text: 'Clear weekly milestones, readable code you own, and fast iterations with zero agency overhead.',
    proof: 'UTC+05:30 · Production Ready',
  },
];

export function AboutSection() {
  const [activeTechId, setActiveTechId] = useState<string>(
    INVENTORY_CATEGORIES[0]?.id ?? 'inv-ai'
  );
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 760 : false
  );
  const [activeWhyIdx, setActiveWhyIdx] = useState(0);
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);

  const artRef = useRef<HTMLDivElement>(null);
  const desktopCardsRef = useRef<HTMLDivElement>(null);
  const techPanelRef = useRef<HTMLDivElement>(null);
  const [techHovered, setTechHovered] = useState(false);
  const whyTrackRef = useRef<HTMLDivElement>(null);
  const whyScrollRef = useRef<number>(0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    let raf = 0;
    const updateProgress = () => {
      raf = 0;
      const el = whyTrackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const headerOffset = 74;
      const viewportH = window.innerHeight - headerOffset;
      const maxScroll = Math.max(1, rect.height - viewportH);
      const scrolled = headerOffset - rect.top;
      whyScrollRef.current = Math.max(0, Math.min(1, scrolled / maxScroll));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isMobile]);

  const scrollToWhyStep = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(WHY_ME_PILLARS.length - 1, idx));
    const el = whyTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const headerOffset = 74;
    const maxScroll = Math.max(1, rect.height - (window.innerHeight - headerOffset));
    const targetProgress = clamped / (WHY_ME_PILLARS.length - 1);
    const targetY = docTop - headerOffset + targetProgress * maxScroll;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleArtPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = artRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty('--ring-x', `${(nx * 14).toFixed(1)}px`);
    el.style.setProperty('--ring-y', `${(ny * 14).toFixed(1)}px`);
  };

  const handleArtPointerLeave = () => {
    const el = artRef.current;
    if (!el) return;
    el.style.setProperty('--ring-x', '0px');
    el.style.setProperty('--ring-y', '0px');
  };

  const activeTechIndex = Math.max(
    0,
    INVENTORY_CATEGORIES.findIndex((c) => c.id === activeTechId)
  );
  const activeCategory = INVENTORY_CATEGORIES[activeTechIndex] ?? INVENTORY_CATEGORIES[0];
  const activeWhy = WHY_ME_PILLARS[activeWhyIdx] ?? WHY_ME_PILLARS[0];

  return (
    <section id="about" className="studio-about section-pad">
      <div className="section-marker about-section-marker">
        <div className="about-marker-tab">
          <span className="section-pill">About Me</span>
        </div>
        <span className="notranslate" translate="no">
          SUFIYAN AHMED · FULL STACK ENGINEER
        </span>
      </div>

      <div className="about-layout">
        <div className="about-statement">
          <div
            ref={artRef}
            className="about-art"
            onPointerMove={handleArtPointerMove}
            onPointerLeave={handleArtPointerLeave}
          >
            <FluidPortraitReveal containerRef={artRef} imageSrc="/sufiyan-portrait.jpg" />
            <span className="about-art-label">THE PERSON / THE PRACTICE</span>

            <span className="about-monogram notranslate" translate="no">
              sa.
            </span>

            <span className="about-art-footer">
              A curious mind.
              <br />
              An engineering approach.
            </span>

            <span className="about-art-hint" aria-hidden="true">
              {isMobile ? '• TAP OR DRAG TO REVEAL' : '• MOVE TO REVEAL'}
            </span>

            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </div>

          <h2>
            I like making
            <br />
            complex things
            <br />
            <em>make sense.</em>
          </h2>
        </div>

        <div className="about-copy">
          <p className="large-copy">{PLAYER_PROFILE.bio}</p>
          <p>
            My work brings together full-stack engineering, data analysis, and
            automation. For me, the interface and the underlying system are part
            of the same problem—both should make the next step clearer for the
            people using them.
          </p>

          {!isMobile && (
            <div className="about-why-block">
              <div ref={desktopCardsRef} className="about-principles-cards">
                <AboutDesktopLiquidMetal
                  cardsContainerRef={desktopCardsRef}
                  hoveredIndex={hoveredCardIdx}
                />
                {WHY_ME_PILLARS.map((item, idx) => (
                  <div
                    key={item.num}
                    className="about-principle-card"
                    onMouseEnter={() => setHoveredCardIdx(idx)}
                    onMouseLeave={() => setHoveredCardIdx(null)}
                  >
                    <div className="about-principle-card-header">
                      <span className="about-principle-card-num">{item.num}</span>
                      <h3 className="about-principle-card-title">{item.title}</h3>
                    </div>
                    <p className="about-principle-card-text">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isMobile && (
            <a className="text-link about-work-link" href="#contact">
              Work with me <ArrowGlyph />
            </a>
          )}
        </div>
      </div>

      {isMobile && (
        <div ref={whyTrackRef} className="about-why-mobile-track">
          <div className="about-why-sticky">
            <AboutWhyWebGLStrip
              items={WHY_ME_PILLARS}
              scrollProgressRef={whyScrollRef}
              onActiveChange={setActiveWhyIdx}
              onSelect={scrollToWhyStep}
            />
            <div className="about-why-caption" aria-live="polite">
              <strong>
                {activeWhy.num} · {activeWhy.tag}
              </strong>
              <span>{activeWhy.proof}</span>
            </div>
            <a className="text-link about-work-link about-work-link--mobile" href="#contact">
              Work with me <ArrowGlyph />
            </a>
          </div>
        </div>
      )}

      <div className="technology-block">
        <div className="technology-header">
          <div className="section-pill-wrap">
            <span className="section-pill">Tech Stack</span>
          </div>
          <h3>
            Technical range.
            <br />
            Practical application.
          </h3>
        </div>

        <div className="technology-tabs-wrap">
          <div
            className="technology-tabs"
            role="tablist"
            aria-label="Technology categories"
          >
            {INVENTORY_CATEGORIES.map((group) => {
              const isSelected = group.id === activeCategory.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`technology-tab${isSelected ? ' is-active' : ''}`}
                  onClick={() => setActiveTechId(group.id)}
                >
                  {group.categoryName}
                </button>
              );
            })}
          </div>

          <div
            ref={techPanelRef}
            className="technology-panel"
            role="tabpanel"
            onMouseEnter={() => setTechHovered(true)}
            onMouseLeave={() => setTechHovered(false)}
          >
            <AboutDesktopLiquidMetal
              cardsContainerRef={techPanelRef}
              selector={null}
              hoveredIndex={techHovered ? 0 : null}
              variantOffset={activeTechIndex + 6}
              borderRadius={14}
            />
            <div key={activeCategory.id} className="technology-panel-inner">
              <div className="technology-panel-head">
                <h4>{activeCategory.name}</h4>
                <p>{activeCategory.description}</p>
              </div>
              <div className="technology-group-drawer">
                <TechIconsRow items={activeCategory.techList} />
              </div>
              <div className="technology-used-in">
                <span className="technology-used-label">APPLIED IN</span>
                <div className="technology-used-tags">
                  {activeCategory.projectsUsed.map((proj) => (
                    <span key={proj} className="technology-used-tag">
                      {proj}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
