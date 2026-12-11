import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './components/dashboard/legacy-shared.css';
import './styles/ui.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
