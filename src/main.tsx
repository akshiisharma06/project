import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {SkillSwapProvider} from './context/SkillSwapContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <SkillSwapProvider>
    <App />
  </SkillSwapProvider>
);
