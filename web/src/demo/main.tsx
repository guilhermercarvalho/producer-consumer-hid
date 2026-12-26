import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StandaloneDemo from './StandaloneDemo.tsx';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StandaloneDemo />
  </StrictMode>
);
