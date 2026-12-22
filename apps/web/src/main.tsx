import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './fonts';
import './index.css';
import { initPlatform } from './lib/platform';

// The native shell restores mirrored progress before the store reads web storage.
void initPlatform().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
