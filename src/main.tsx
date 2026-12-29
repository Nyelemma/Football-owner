import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/inter';
import './styles/app.css';
import { App } from './ui/App';
createRoot(document.getElementById('root')!).render(<App />);
/** Lets the game open without a connection. Careers are stored separately and do not depend on it. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) { const go = () => { navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Offline play is not available:', e)); }; if (document.readyState === 'complete') go(); else addEventListener('load', go); }
