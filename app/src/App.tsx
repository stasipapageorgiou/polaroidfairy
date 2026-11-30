import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ComponentsPage } from './features/dev/ComponentsPage';
import { DevMenu } from './features/dev/DevMenu';
import { isDevMode } from './features/dev/devMode';
import { Home } from './features/gallery/Home';

function Placeholder({ title }: { title: string }) {
  return (
    <main style={{ padding: 'var(--screen-margin)' }}>
      <h1>{title}</h1>
    </main>
  );
}

/** Checks dev mode when the page opens, since it can be turned on after launch. */
function DevOnly({ children }: { children: ReactNode }) {
  return isDevMode() ? children : <Navigate to="/" replace />;
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<Home />} />
        {/* Milestones 2–5 fill these in. */}
        <Route path="/p/:id" element={<Placeholder title="Details" />} />
        <Route path="/add" element={<Placeholder title="Add a Polaroid" />} />
        <Route path="/done/:id" element={<Placeholder title="Hung up!" />} />
        <Route path="/dev" element={<DevOnly><DevMenu /></DevOnly>} />
        <Route path="/components" element={<DevOnly><ComponentsPage /></DevOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
