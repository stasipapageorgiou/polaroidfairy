import { useState } from 'react';
import { Link } from 'react-router';
import { usePolaroids } from '../../hooks/usePolaroids';
import { loadSamples } from '../../services/sample/loadSamples';
import { polaroids } from '../../services/storage/repository';
import './dev.css';

/** Dev-only tools: load sample data, clear local data, and open the components page. */
export function DevMenu() {
  const list = usePolaroids();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function onLoad() {
    setBusy(true);
    try {
      const n = await loadSamples(polaroids, (done, total) => setStatus(`Drawing sample ${done} of ${total}…`));
      setStatus(`Loaded ${n} sample Polaroids.`);
    } catch (e) {
      setStatus(`Couldn't load the samples. ${e instanceof Error ? e.message : ''}`.trim());
    } finally {
      setBusy(false);
    }
  }

  async function onClear() {
    if (!window.confirm('Clear every Polaroid on this phone? This can’t be undone.')) return;
    await polaroids.clear();
    setStatus('Cleared all local Polaroids.');
  }

  return (
    <main className="dev">
      <header className="dev__header">
        <Link className="dev__back" to="/">
          Back to gallery
        </Link>
        <h1>Dev menu</h1>
      </header>
      <p className="dev__note">
        {list ? `${list.length} Polaroid${list.length === 1 ? '' : 's'} on this phone.` : 'Counting Polaroids…'}
      </p>
      <div className="dev__actions">
        <button className="dev__button" type="button" onClick={onLoad} disabled={busy}>
          Load 30 sample Polaroids
        </button>
        <button className="dev__button dev__button--secondary" type="button" onClick={onClear} disabled={busy}>
          Clear all local data
        </button>
        <Link className="dev__back" to="/components">
          Open the components page
        </Link>
      </div>
      <p className="dev__status" role="status" aria-live="polite">
        {status}
      </p>
    </main>
  );
}
