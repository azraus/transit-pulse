import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Shared UI font (Archivo, SIL Open Font License 1.1) — variable weight and width axes.
import '@fontsource-variable/archivo/wdth.css';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
