import { ArrowGlyph } from './ArrowGlyph';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ProjectContact } from './ProjectContact';
import { AboutSection } from './AboutSection';
import { projectOrder, projectPresentation, type ProjectId } from './projectPresentation';
import { ProcessSection } from './ProcessSection';
import { LiquidTextMorph } from './LiquidTextMorph';
import { TechIconsRow } from './TechIconsRow';
import { FloatingNavBar } from './FloatingNavBar';
import { HeaderClock, HeaderLang } from './HeaderMeta';
import { WorkFolderAccordion } from './WorkFolderAccordion';
import { IridescenceBg } from './IridescenceBg';
const CaseStudy = lazy(() => import('./CaseStudy'));
const baseTitle = 'Sufiyan Ahmed — Independent Engineer · Web, Data & AI';
const services = [
  ['Web applications','Software built around how you work.','Internal tools, client portals and SaaS products with thoughtful interfaces, authentication and a dependable data layer.','React / Next.js / TypeScript'],
  ['Data & analytics','Make your information useful.','Excel ingestion, interactive dashboards and reporting systems that turn scattered data into a clear operational picture.','SheetJS / Python / Tableau / Power BI'],
  ['Automation','Give repetitive work a better system.','Connected workflows, API integrations and automated reporting that reduce the manual steps between input and output.','APIs / n8n / Google Apps Script'],
  ['AI applications','Practical intelligence, built into the workflow.','Resume tools, assistants and structured LLM integrations with clear input boundaries and useful application outputs.','Gemini / Prompt workflows / Firebase'],
  ['Technical systems','A solid foundation for what comes next.','Application architecture, database design and integrations that keep responsibilities clear as a product grows.','System design / SQL / REST & GraphQL'],
  ['Performance marketing','Turn ad spend into measurable growth.','Paid acquisition campaigns, conversion tracking, landing page funnels and attribution reporting built to scale ROI.','Google Ads / Meta Ads / GA4 / Google Tag Manager'],
];
function caseFromHash(): ProjectId | null {
  return projectOrder.find(id => location.hash === `#case/${projectPresentation[id].slug}`) ?? null;
}

function FooterWordmark() {
  const containerRef = useRef<HTMLAnchorElement>(null);
  const desktopTextRef = useRef<HTMLSpanElement>(null);
  const desktopArrowRef = useRef<HTMLSpanElement>(null);
  const mobileText1Ref = useRef<HTMLSpanElement>(null);
  const mobileText2Ref = useRef<HTMLSpanElement>(null);
  const progressTrackRef = useRef<HTMLSpanElement>(null);
  const progressFillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let wasAtEnd = false;
    const io = new IntersectionObserver(
      (entries) => {
        const isAtEnd = entries.some((entry) => entry.isIntersecting);
        if (progressFillRef.current) {
          progressFillRef.current.classList.toggle('is-drawn', isAtEnd);
        }
        if (isAtEnd && !wasAtEnd) {
          container.classList.remove('is-elastic');
          void container.offsetWidth;
          container.classList.add('is-elastic');
        } else if (!isAtEnd) {
          container.classList.remove('is-elastic');
        }
        wasAtEnd = isAtEnd;
      },
      { threshold: 0.35 }
    );

    io.observe(container);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let lastWidth = 0;
    const fit = () => {
      const containerWidth = container.clientWidth;
      if (containerWidth <= 0) return;

      const isMobile = window.matchMedia('(max-width: 640px)').matches;

      if (isMobile) {
        if (mobileText1Ref.current) {
          const el1 = mobileText1Ref.current;
          const currentSize1 = parseFloat(window.getComputedStyle(el1).fontSize) || 80;
          const w1 = el1.getBoundingClientRect().width;
          if (w1 > 0) {
            const target1 = (containerWidth / w1) * currentSize1 * 0.98;
            container.style.setProperty('--footer-line1-size', `${Math.max(40, target1)}px`);
          }
        }

        if (mobileText2Ref.current) {
          const el2 = mobileText2Ref.current;
          const currentSize2 = parseFloat(window.getComputedStyle(el2).fontSize) || 80;
          const w2 = el2.getBoundingClientRect().width;
          if (w2 > 0) {
            const target2 = (containerWidth / w2) * currentSize2 * 0.98;
            container.style.setProperty('--footer-line2-size', `${Math.max(38, target2)}px`);
          }
        }
      } else {
        if (containerWidth === lastWidth) return;
        lastWidth = containerWidth;
        const textEl = desktopTextRef.current;
        const arrowEl = desktopArrowRef.current;
        if (textEl && arrowEl) {
          const currentSize = parseFloat(window.getComputedStyle(container).fontSize) || 100;
          const textWidth = textEl.getBoundingClientRect().width;
          const arrowWidth = arrowEl.getBoundingClientRect().width;
          const totalWidth = textWidth + arrowWidth;

          if (totalWidth > 0) {
            const targetSize = (containerWidth / totalWidth) * currentSize * 0.985;
            container.style.setProperty('--footer-name-size', `${Math.max(20, targetSize)}px`);
          }
        }
      }

      // Align scroll progress line cleanly from the first letter to the exact end character
      if (progressTrackRef.current) {
        const cRect = container.getBoundingClientRect();
        const endEl = isMobile ? mobileText2Ref.current : desktopArrowRef.current;
        if (endEl && cRect.width > 0) {
          const endRect = endEl.getBoundingClientRect();
          const exactWidth = Math.max(0, Math.min(cRect.width, endRect.right - cRect.left));
          if (exactWidth > 20) {
            progressTrackRef.current.style.width = `${exactWidth.toFixed(1)}px`;
          }
        }
      }
    };

    const ro = new ResizeObserver(fit);
    ro.observe(container);
    window.addEventListener('resize', fit);
    fit();

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        lastWidth = 0;
        fit();
      });
    }

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  return (
    <a
      ref={containerRef}
      className="wordmark notranslate"
      translate="no"
      href="#top"
      aria-label="Sufiyan Ahmed — back to top"
    >
      <span ref={progressTrackRef} className="footer-scroll-track" aria-hidden="true">
        <span ref={progressFillRef} className="footer-scroll-fill" />
      </span>
      <span ref={desktopTextRef} className="footer-name-text">Sufiyan Ahmed</span>
      <span ref={desktopArrowRef} className="footer-name-arrow" aria-hidden="true"><ArrowGlyph /></span>

      <span className="footer-mobile-view" aria-hidden="true">
        <span className="footer-mobile-row1">
          <span ref={mobileText1Ref} className="footer-mobile-text1">Sufiyan</span>
        </span>
        <span className="footer-mobile-row2">
          <span ref={mobileText2Ref} className="footer-mobile-text2">
            <span>Ahmed</span>
            <span className="footer-mobile-arrow"><ArrowGlyph /></span>
          </span>
        </span>
      </span>
    </a>
  );
}

export function StudioPage() {
  const [activeCase,setActiveCase] = useState<ProjectId|null>(caseFromHash);
  const [openService, setOpenService] = useState<string | null>(null);
  const [isWorkExpanded, setIsWorkExpanded] = useState(false);
  const [soundOn,setSoundOn] = useState(false);
  const audio = useRef<typeof import('../../utils/soundManager')['soundManager'] | null>(null);
  const returnScroll = useRef<number|null>(null);
  const contactPending = useRef(false);
  const main = useRef<HTMLElement>(null);
  const serviceListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const listEl = serviceListRef.current;
    if (!listEl) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          listEl.classList.add('is-lines-drawn');
        } else {
          listEl.classList.remove('is-lines-drawn');
        }
      },
      { threshold: 0.25, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(listEl);
    return () => io.disconnect();
  }, []);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const phone = matchMedia('(max-width: 640px)');
    const laptop = matchMedia('(min-width: 1101px)');
    const update = () => {
      const scrolled = scrollY > 16;
      element.classList.toggle('phone-glass-scrolled', phone.matches && scrolled);
      element.classList.toggle('laptop-glass-scrolled', laptop.matches && scrolled);
      const hadRect = element.classList.contains('is-header-scrolled');
      if (hadRect !== scrolled) {
        element.classList.toggle('is-header-scrolled', scrolled);
        window.dispatchEvent(new CustomEvent('studio-header-scroll-shape'));
      }
    };
    const sync = () => {
      window.removeEventListener('scroll', update);
      window.addEventListener('scroll', update, { passive: true });
      update();
    };
    sync();
    phone.addEventListener('change', sync);
    laptop.addEventListener('change', sync);
    return () => {
      window.removeEventListener('scroll', update);
      phone.removeEventListener('change', sync);
      laptop.removeEventListener('change', sync);
      element.classList.remove('phone-glass-scrolled', 'laptop-glass-scrolled', 'is-header-scrolled');
    };
  }, []);
  const play = () => { if(soundOn && !matchMedia('(prefers-reduced-motion: reduce)').matches) audio.current?.playSound('CARD_CLICK'); };
  const closeCase = useCallback(() => {
    if(returnScroll.current === null && !contactPending.current) returnScroll.current = Math.max(0, (document.getElementById('work')?.getBoundingClientRect().top ?? 0) + scrollY - 90);
    history.replaceState(null,'',`${location.pathname}${location.search}#${contactPending.current ? 'contact' : 'work'}`);
    setActiveCase(null);
  },[]);
  const openCase = (id: ProjectId) => {
    returnScroll.current = scrollY; play(); location.hash = `case/${projectPresentation[id].slug}`;
  };
  useEffect(() => {
    const hash = () => setActiveCase(caseFromHash());
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => { if(preference.matches) { if(audio.current?.isSoundEnabled()) audio.current.toggleSound(); setSoundOn(false); } };
    window.addEventListener('hashchange',hash); preference.addEventListener('change',motion);
    return () => { window.removeEventListener('hashchange',hash); preference.removeEventListener('change',motion); audio.current?.setScene('PORTFOLIO'); };
  },[]);
  useEffect(() => {
    document.title = activeCase ? `${projectPresentation[activeCase].shortName} — Sufiyan Ahmed` : baseTitle;
    if(activeCase) return;
    const frame = requestAnimationFrame(() => {
      if(contactPending.current) { contactPending.current=false; document.getElementById('contact')?.scrollIntoView({behavior:'instant'}); }
      else if(returnScroll.current!==null) { window.scrollTo({top:returnScroll.current,behavior:'instant'}); returnScroll.current=null; }
    });
    return () => cancelAnimationFrame(frame);
  },[activeCase]);
  useEffect(() => {
    const elements = main.current?.querySelectorAll<HTMLElement>('[data-reveal]');
    if(!elements || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if(entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }),{threshold:.08});
    elements.forEach(element=>observer.observe(element));
    return ()=>observer.disconnect();
  },[]);

  useEffect(() => {
    const pairs: Array<[string, string, number, string]> = [
      ['.selected-work', '.work-marker-tab', 16, '#CAE8E8'],
      ['.studio-services', '.services-marker-tab', 16, '#FFFBD4'],
      ['.studio-process-cylinder', '.process-marker-tab', 16, '#050A30'],
      ['.studio-about', '.about-marker-tab', 16, '#0E131A'],
      ['.studio-contact', '.contact-marker-tab', 0, '#48252F'],
    ];

    const updateFolderBgs = () => {
      const mobile = window.innerWidth <= 760;
      const topY = mobile ? 7 : 9;
      const tabR = mobile ? 14 : 22;
      const cr = mobile ? 12 : 16;

      for (const [secSel, tabSel, desktopBr, fill] of pairs) {
        const sec = document.querySelector<HTMLElement>(secSel);
        const tab = sec?.querySelector<HTMLElement>(tabSel);
        if (!sec || !tab) continue;

        const w = sec.offsetWidth;
        const h = sec.offsetHeight;
        const tabW = tab.offsetWidth;
        const tabH = tab.offsetHeight;
        const br = desktopBr === 0 ? 0 : cr;

        if (w <= 0 || h <= tabH + cr || tabW <= tabR) continue;

        const bottomPart =
          br > 0
            ? `L ${w} ${h - br} Q ${w} ${h} ${w - br} ${h} L ${br} ${h} Q 0 ${h} 0 ${h - br} Z`
            : `L ${w} ${h} L 0 ${h} Z`;

        const d = [
          `M 0 ${tabH + cr}`,
          `Q 0 ${tabH} ${cr} ${tabH}`,
          `L ${tabW - tabR} ${tabH}`,
          `Q ${tabW} ${tabH} ${tabW} ${tabH - tabR}`,
          `L ${tabW} ${topY + tabR}`,
          `Q ${tabW} ${topY} ${tabW + tabR} ${topY}`,
          `L ${w - cr} ${topY}`,
          `Q ${w} ${topY} ${w} ${topY + cr}`,
          bottomPart,
        ].join(' ');

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="${fill}"/></svg>`;
        sec.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
        sec.style.backgroundRepeat = 'no-repeat';
        sec.style.backgroundSize = '100% 100%';
      }

      const headerEl = document.querySelector<HTMLElement>('.studio-header');
      const wordmarkEl = headerEl?.querySelector<HTMLElement>('.wordmark');
      if (headerEl && wordmarkEl) {
        const w = headerEl.offsetWidth;
        const h = headerEl.offsetHeight;
        const tabW = wordmarkEl.offsetWidth;
        const tabH = wordmarkEl.offsetHeight;
        const isRect = headerEl.classList.contains('is-header-scrolled');
        const hTopY = isRect ? 0 : topY;
        const br = isRect ? 0 : mobile ? 14 : 24;
        const r = isRect ? 0 : mobile ? 14 : 22;
        if (w > tabW + r && h > hTopY + r && tabH > hTopY + r) {
          const isTwoRow = tabH < h - 2;
          const d = isRect
            ? `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`
            : isTwoRow
              ? [
                  `M 0 ${tabH}`,
                  `L ${Math.max(0, tabW - br)} ${tabH}`,
                  `Q ${tabW} ${tabH} ${tabW} ${tabH - br}`,
                  `L ${tabW} ${hTopY + r}`,
                  `Q ${tabW} ${hTopY} ${tabW + r} ${hTopY}`,
                  `L ${w} ${hTopY}`,
                  `L ${w} ${h}`,
                  `L 0 ${h}`,
                  'Z',
                ].join(' ')
              : [
                  `M ${Math.max(0, tabW - br)} ${h}`,
                  `Q ${tabW} ${h} ${tabW} ${h - br}`,
                  `L ${tabW} ${hTopY + r}`,
                  `Q ${tabW} ${hTopY} ${tabW + r} ${hTopY}`,
                  `L ${w} ${hTopY}`,
                  `L ${w} ${h}`,
                  'Z',
                ].join(' ');
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="#0C1E29"/></svg>`;
          const cutoutEl = headerEl.querySelector<HTMLElement>('.studio-header-cutout');
          if (cutoutEl) {
            cutoutEl.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
            cutoutEl.style.backgroundRepeat = 'no-repeat';
            cutoutEl.style.backgroundSize = '100% 100%';
          }
        }
      }
    };

    const ro = new ResizeObserver(updateFolderBgs);
    for (const [secSel, tabSel] of pairs) {
      const sec = document.querySelector<HTMLElement>(secSel);
      const tab = sec?.querySelector<HTMLElement>(tabSel);
      if (sec) ro.observe(sec);
      if (tab) ro.observe(tab);
    }
    const headerEl = document.querySelector<HTMLElement>('.studio-header');
    const wordmarkEl = headerEl?.querySelector<HTMLElement>('.wordmark');
    if (headerEl) ro.observe(headerEl);
    if (wordmarkEl) ro.observe(wordmarkEl);

    updateFolderBgs();
    window.addEventListener('resize', updateFolderBgs, { passive: true });
    window.addEventListener('studio-header-scroll-shape', updateFolderBgs);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateFolderBgs);
      window.removeEventListener('studio-header-scroll-shape', updateFolderBgs);
    };
  }, [isWorkExpanded, openService]);

  return <>
    <IridescenceBg color={[1, 1, 1]} speed={0.65} amplitude={0.1} mouseReact={false} />
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="studio-header" ref={header}>
      <IridescenceBg
        className="studio-header-iridescence"
        color={[1, 1, 1]}
        speed={0.65}
        amplitude={0.1}
        mouseReact={false}
        matchViewport
      />
      <div className="studio-header-cutout" aria-hidden="true" />
      <a className="wordmark notranslate" translate="no" href="#top" aria-label="Sufiyan Ahmed home">
        <span className="identity-mark" aria-hidden="true">s/a.</span>
        <span className="identity-name">Sufiyan Ahmed<small>INDEPENDENT ENGINEER</small></span>
      </a>

      {/* 1. Time in the exact middle of the header */}
      <HeaderClock />

      {/* 2. Language option placed between Time and Start a project */}
      <div className="header-right-group">
        <HeaderLang />
        <nav aria-label="Main navigation">
          <a className="header-cta" href="#contact"><span>Start a project</span><span className="header-cta-arrow" aria-hidden="true"><ArrowGlyph/></span></a>
        </nav>
      </div>
    </header>
    <main id="main" ref={main}>
      <section id="top" className="studio-hero">
        <div className="hero-layout"><div className="hero-copy"><span className="hero-kicker">THOUGHTFULLY ENGINEERED.</span><h1><LiquidTextMorph statements={['Complexity,<br/>meet <em>clarity.</em>', 'Ambition,<br/>meet <em>momentum.</em>', 'Ideas,<br/>meet <em>execution.</em>']} /></h1><p className="hero-bio">I’m Sufiyan Ahmed, a full-stack engineer building web applications,<br className="hero-bio-break" /> data systems and AI tools that make business work better.</p><div className="hero-actions"><a className="button" href="#work">View selected work <span>↓</span></a></div></div></div>
      </section>
      <section id="work" className="selected-work section-pad">
        <div className="section-marker work-section-marker">
          <div className="work-marker-tab">
            <span className="section-pill">Selected Work</span>
          </div>
        </div>
        <div className="section-heading work-heading">
          <h2>Proof, in<br/><em>practice.</em></h2>
          <p>From the spreadsheet to the interface.<br/>A selection of applications that turn complex workflows into clear, usable software.</p>
        </div>

        <div className="work-hero-prompt-wrap">
          <button 
            type="button"
            className="work-reference-prompt"
            onClick={() => {
              if (isWorkExpanded) {
                setIsWorkExpanded(false);
                document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
              } else {
                setIsWorkExpanded(true);
              }
            }}
            aria-expanded={isWorkExpanded}
            aria-controls="work-projects-list"
          >
            <span>Need a website, app, AI tool or reports? <span className="work-prompt-orange">See all our services</span></span>
            <span className="prompt-arrow" aria-hidden="true"><ArrowGlyph /></span>
          </button>
        </div>

        <div style={{ display: isWorkExpanded ? 'block' : 'none' }}>
          <WorkFolderAccordion
            onOpenCase={openCase}
            onMinimize={() => {
              setIsWorkExpanded(false);
              document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        </div>

        <div className="studio-manifesto" aria-label="Engineering approach">
          <div className="section-pill-wrap"><span className="section-pill">Philosophy</span></div>
          <p>Make the complex<br/><span className="manifesto-outline">understandable.</span><br/>Make the useful <em>beautiful.</em></p>
          <div className="manifesto-bottom"><span>Data → insight. Ideas → products.</span><p>I connect thoughtful interfaces with the engineering beneath them. So your software doesn’t just work. It makes work better.</p></div>
        </div>
      </section>
      <section id="services" className="studio-services section-pad">
        <div className="section-marker services-section-marker">
          <div className="services-marker-tab">
            <span className="section-pill">Services</span>
          </div>
        </div>
        <div className="section-heading"><h2>Your next chapter.<br/><em>Built together.</em></h2><p>You don’t need to arrive with a technical specification. A messy workflow, an underused dataset or an idea worth testing is a good starting point.</p></div><div ref={serviceListRef} className="service-list">{services.map(([title,lead,copy,tools],index)=>{
          const isOpen = openService === title;
          return (
            <details
              key={title}
              name="services-list"
              open={isOpen}
              onToggle={e => {
                const isNowOpen = (e.currentTarget as HTMLDetailsElement).open;
                if (isNowOpen) setOpenService(title);
                else if (openService === title) setOpenService(null);
              }}
            >
              <summary
                onClick={e => {
                  e.preventDefault();
                  setOpenService(current => (current === title ? null : title));
                }}
              >
                <span>0{index+1}</span>
                <h3>{title}</h3>
                <p>{lead}</p>
                <b aria-hidden="true">+</b>
              </summary>
              <div className="service-detail">
                <div className="service-detail-left">
                  <p>{copy}</p>
                  <a href="#contact" className="service-discuss-link">Let’s discuss it <ArrowGlyph/></a>
                </div>
                <div className="service-detail-right">
                  <TechIconsRow items={tools.split(' / ').map(t=>t.trim())} className="service-tech-icons" />
                </div>
              </div>
            </details>
          );
        })}</div></section>
      <ProcessSection />
      <AboutSection />
      <ProjectContact/>
    </main>
    <footer className="studio-footer"><FooterWordmark /><div><span>© {new Date().getFullYear()}</span><a href="#top">Back to top ↑</a></div></footer>
    <FloatingNavBar activeCase={activeCase} onCloseCase={closeCase} />
    {activeCase&&<Suspense fallback={<div className="case-loading" role="status"><p>Opening case study…</p><button onClick={closeCase}>Back to work</button></div>}><CaseStudy key={activeCase} id={activeCase} onClose={closeCase} onContact={()=>{contactPending.current=true;closeCase();}}/></Suspense>}
  </>;
}
