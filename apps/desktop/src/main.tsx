import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Inject accessibility skip link (devrules §8.1)
const skipLink = document.createElement('a');
skipLink.href = '#kv-main';
skipLink.className = 'kv-skip-link';
skipLink.textContent = 'Skip to main content';
document.body.prepend(skipLink);

// aria-live region for screen reader announcements
const liveRegion = document.createElement('div');
liveRegion.id = 'kv-live';
liveRegion.setAttribute('aria-live', 'polite');
liveRegion.setAttribute('aria-atomic', 'true');
liveRegion.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;';
document.body.appendChild(liveRegion);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
