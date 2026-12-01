import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './design-system/fonts.css';
import './design-system/theme.css';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';

// Offline support. When a new version is deployed, the service worker downloads it in the
// background and this reloads the page onto it, instead of waiting for the next launch.
// It also checks for updates each time the app comes back to the front.
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
    });
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
