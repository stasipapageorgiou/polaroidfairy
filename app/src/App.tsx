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

export function App() {
  const dev = isDevMode();
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<Home />} />
        {/* Milestones 2–5 fill these in. */}
        <Route path="/p/:id" element={<Placeholder title="Details" />} />
        <Route path="/add" element={<Placeholder title="Add a Polaroid" />} />
        <Route path="/done/:id" element={<Placeholder title="Hung up!" />} />
        {dev ? <Route path="/dev" element={<DevMenu />} /> : null}
        {dev ? <Route path="/components" element={<ComponentsPage />} /> : null}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
