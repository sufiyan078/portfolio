import { useCallback, useEffect, useRef, useState } from 'react';
import { ProcessWebGLStrip } from './ProcessWebGLStrip';

export const PROCESS_STEPS = [
  {
    num: '01',
    name: 'Understand',
    title: 'Start with the right problem.',
    desc: 'Clarify the people, workflow, constraints and what a useful outcome looks like.',
    deliverable: 'Scope & Constraints Brief',
    mark: '↗',
  },
  {
    num: '02',
    name: 'Structure',
    title: 'Make the moving parts clear.',
    desc: 'Map the information, data model and system boundaries before building around them.',
    deliverable: 'Data Model & Architecture',
    mark: '⊞',
  },
  {
    num: '03',
    name: 'Build',
    title: 'Turn the model into a product.',
    desc: 'Develop the interface, application logic and integrations in manageable iterations.',
    deliverable: 'Working Product Iterations',
    mark: '⌘',
  },
  {
    num: '04',
    name: 'Validate',
    title: 'Test the reality, not just the happy path.',
    desc: 'Check usability, data quality, edge cases and performance against the actual workflow.',
    deliverable: 'Edge-Case & Load Audit',
    mark: '✓',
  },
  {
    num: '05',
    name: 'Launch',
    title: 'Ship it properly.',
    desc: 'Deploy, document and set up tracking from day one, so every result is measurable.',
    deliverable: 'Live Deploy & Analytics Setup',
    mark: '↗',
  },
  {
    num: '06',
    name: 'Grow',
    title: 'Turn the product into results.',
    desc: 'Read the data, run performance campaigns and improve what converts.',
    deliverable: 'Growth Reports & Iterations',
    mark: '↗',
  },
] as const;

export function ProcessSection() {
  const total = PROCESS_STEPS.length;
  const maxIndex = total - 1;
  const trackRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);

  // Scroll-driven progression from Card 01 -> Card 05 (right to left), then releases to next slide
  useEffect(() => {
    const updateFromScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const headerOffset = window.innerWidth <= 760 ? 74 : 90;
      const stageHeight = Math.max(1, window.innerHeight - headerOffset);
      const scrollable = Math.max(1, rect.height - stageHeight);
      const passed = Math.max(0, Math.min(scrollable, headerOffset - rect.top));
      scrollProgressRef.current = passed / scrollable;
    };

    window.addEventListener('scroll', updateFromScroll, { passive: true });
    window.addEventListener('resize', updateFromScroll, { passive: true });
    updateFromScroll();

    return () => {
      window.removeEventListener('scroll', updateFromScroll);
      window.removeEventListener('resize', updateFromScroll);
    };
  }, []);

  const scrollToStep = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(maxIndex, targetIdx));
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const headerOffset = window.innerWidth <= 760 ? 74 : 90;
      const stageHeight = Math.max(1, window.innerHeight - headerOffset);
      const scrollable = Math.max(1, rect.height - stageHeight);
      const trackTop = rect.top + scrollTop - headerOffset;
      const targetScroll = trackTop + (clamped / maxIndex) * scrollable;

      window.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: 'smooth',
      });
    },
    [maxIndex]
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToStep(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToStep(activeIndex - 1);
    }
  };

  const activeStep = PROCESS_STEPS[activeIndex];

  return (
    <section
      id="process"
      ref={trackRef}
      className="studio-process-cylinder-track"
      onKeyDown={onKeyDown}
      tabIndex={0}
      aria-label="How I Work"
    >
      <div className="studio-process-cylinder">
        <div className="section-marker process-section-marker">
          <div className="process-marker-tab">
            <span className="section-pill">How I Work</span>
          </div>
        </div>

        <div className="process-cylinder-header">
          <h2>
            Less mystery. <em>More momentum.</em>
          </h2>
        </div>

        <ProcessWebGLStrip
          steps={PROCESS_STEPS}
          scrollProgressRef={scrollProgressRef}
          onActiveChange={setActiveIndex}
          onSelectStep={scrollToStep}
        />

        <div className="process-active-caption" aria-live="polite">
          <strong>{activeStep.num} · {activeStep.name}</strong>
          <span>{activeStep.deliverable}</span>
        </div>
      </div>
    </section>
  );
}
