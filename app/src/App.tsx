import { BrowserRouter, Route, Routes } from 'react-router';

function Placeholder({ title }: { title: string }) {
  return (
    <main>
      <h1>{title}</h1>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<Placeholder title="The Polaroid Fairy" />} />
        <Route path="*" element={<Placeholder title="The Polaroid Fairy" />} />
      </Routes>
    </BrowserRouter>
  );
}
