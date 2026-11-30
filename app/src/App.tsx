import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { ComponentsPage } from './features/dev/ComponentsPage';
import { DevMenu } from './features/dev/DevMenu';
import { isDevMode } from './features/dev/devMode';
import { GalleryProvider } from './features/gallery/GalleryState';
import { Home } from './features/gallery/Home';
import { DetailsPage } from './features/details/DetailsPage';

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

const router = createBrowserRouter(
  [
    { path: '/', element: <Home /> },
    { path: '/p/:id', element: <DetailsPage /> },
    // Milestones 4–5 fill these in.
    { path: '/add', element: <Placeholder title="Add a Polaroid" /> },
    { path: '/done/:id', element: <Placeholder title="Hung up!" /> },
    { path: '/dev', element: <DevOnly><DevMenu /></DevOnly> },
    { path: '/components', element: <DevOnly><ComponentsPage /></DevOnly> },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') },
);

export function App() {
  return (
    <GalleryProvider>
      <RouterProvider router={router} />
    </GalleryProvider>
  );
}
