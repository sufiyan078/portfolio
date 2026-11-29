import { StudioPage } from './components/studio/StudioPage';
import { CustomCursor } from './components/studio/CustomCursor';
import { IntroPreloader } from './components/studio/IntroPreloader';
import './components/studio/studio.css';
import './components/studio/art-direction.css';

export default function App() {
  return (
    <>
      <IntroPreloader />
      <StudioPage />
      <CustomCursor />
    </>
  );
}
