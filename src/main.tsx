import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/inter';
import './styles/app.css';
import { App } from './ui/App';
createRoot(document.getElementById('root')!).render(<App />);
