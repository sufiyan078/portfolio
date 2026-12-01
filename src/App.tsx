import { useEffect } from 'react';
import { StudioPage } from './components/studio/StudioPage';
import { startPageSmoothScroll, stopPageSmoothScroll } from './components/studio/smoothScroll';
import { CustomCursor } from './components/studio/CustomCursor';
import { IntroPreloader } from './components/studio/IntroPreloader';
import './components/studio/studio.css';
import './components/studio/art-direction.css';

export default function App() {
  useEffect(() => {
    startPageSmoothScroll();
    return stopPageSmoothScroll;
  }, []);

  return (
    <>
      <IntroPreloader />
      <StudioPage />
      <CustomCursor />
    </>
  );
}
