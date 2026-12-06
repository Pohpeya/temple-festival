import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { html } from 'htm/react';
import { App } from './App.js';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    html`<${StrictMode}><${App} /><//>`
  );
}
