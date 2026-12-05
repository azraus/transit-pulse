import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import CongestionPreview from './congestion/CongestionPreview';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CongestionPreview />
  </StrictMode>,
);
