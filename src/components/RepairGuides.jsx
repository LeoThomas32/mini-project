import { useState } from 'react';

export default function RepairGuides({ deviceName }) {
  const [model, setModel] = useState(deviceName || '');
  const [issue, setIssue] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const search = [model.trim(), issue.trim()].filter(Boolean).join(' ');
  const webUrl = `https://www.ifixit.com/Search?query=${encodeURIComponent(search)}`;

  async function findGuides(event) {
    event.preventDefault();
    if (!model.trim() || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch(`/api/repair-guides?q=${encodeURIComponent(search)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Guide lookup is unavailable.');
      setResult(data);
    } catch (error) {
      setResult({ error: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="assessment-breakdown repair-guide-search">
      <h3>Find repair guides on iFixit</h3>
      <form onSubmit={findGuides}>
        <div className="lifecycle-fields">
          <label>Exact device model
            <input required maxLength={80} value={model} placeholder="e.g. Samsung Galaxy A52"
              onChange={(event) => { setModel(event.target.value); setResult(null); }} disabled={busy} />
          </label>
          <label>Problem or part (optional)
            <input maxLength={60} value={issue} placeholder="e.g. cracked screen"
              onChange={(event) => { setIssue(event.target.value); setResult(null); }} disabled={busy} />
          </label>
        </div>
        <button className="btn btn-secondary" disabled={busy || !model.trim()}>
          {busy ? 'Searching…' : 'Find guides'}
        </button>
      </form>
      <div aria-live="polite">
        {result?.error && <p>{result.error}</p>}
        {result?.guides?.length === 0 && <p>No matching guides. Check your model name or try a shorter search.</p>}
        {result?.guides?.length > 0 && <p>Confirm the exact model on iFixit before following a guide. The original guide includes its authors and available parts and tools.</p>}
        {result?.guides?.length > 0 && <ul>{result.guides.map(({ title, url }) =>
          <li key={url}><a href={url} target="_blank" rel="noopener">{title}</a></li>
        )}</ul>}
      </div>
      {model.trim() && <p><a href={webUrl} target="_blank" rel="noopener">Search directly on iFixit</a></p>}
    </section>
  );
}
