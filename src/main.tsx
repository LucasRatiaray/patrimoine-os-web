import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './components/dashboard/legacy-shared.css';
import './styles/ui.css';
import App from './App.tsx';
import { initMonitoring } from './services/monitoring';
import { analytics } from './services/analyticsService';

initMonitoring();
analytics.init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
