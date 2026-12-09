import { useState } from 'react';
import { importLinks } from '../api/linksApi';

export default function ImportDialog({ onClose, onImported }) {
  const [text, setText] = useState(''); // controlled textarea
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const urls = text.split(/\s+/).map((u) => u.trim()).filter(Boolean);

  async function handleSubmit(e) {
    e.preventDefault();
    if (urls.length === 0) return setError('Paste at least one URL');
    if (urls.length > 50) return setError('Max 50 URLs at a time');
    setBusy(true);
    setError('');
    try {
      setResult(await importLinks(urls)); // server replies 202 right away
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="dialog card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>Bulk import</h2>
        {result ? (
          <>
            <p>
              ✅ {result.queued} link{result.queued === 1 ? '' : 's'} added. Previews are loading in the background.
            </p>
            <p className="muted small">
              Skipped: {result.skipped.duplicates} already saved / repeated, {result.skipped.invalid} invalid.
            </p>
            <div className="dialog-actions">
              <button type="button" className="primary" onClick={onImported}>Done</button>
            </div>
          </>
        ) : (
          <>
            <label>
              One URL per line (max 50)
              <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'https://react.dev\nhttps://nodejs.org'} />
            </label>
            <p className="muted small">{urls.length} URL{urls.length === 1 ? '' : 's'}</p>
            {error && <p className="form-error">{error}</p>}
            <div className="dialog-actions">
              <button type="button" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary" disabled={busy}>{busy ? 'Importing…' : 'Import'}</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
