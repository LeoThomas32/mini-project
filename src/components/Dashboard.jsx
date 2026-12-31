import { useState } from 'react';

const HISTORY_KEY = 'device-triage-history-v1';

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveHistory(records) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
}

export function Dashboard({ history, view, onStart, onOpen, onDelete }) {
  const [pending, setPending] = useState(null);
  const actions = ['repair', 'reuse', 'resell', 'donate', 'recycle'];
  const average = history.length
    ? Math.round(history.reduce((sum, record) => sum + record.recommendation.assessment.sustainability, 0) / history.length)
    : null;
  return (
    <section className="card">
      <h2 className="card-title">{view === 'history' ? 'Assessment history' : 'What should you do with your device?'}</h2>
      {view !== 'history' && <>
        <p className="card-subtitle">Identify your device from a photo and find the best next step based on its condition.</p>
        <button className="btn btn-primary" onClick={onStart}>Analyse Your Device</button>
        <div className="lifecycle-grid">
          <div><strong>{history.length}</strong> Devices assessed</div>
          <div><strong>{average ?? '—'}</strong> Average sustainability score</div>
        </div>
        <div className="lifecycle-grid">
          {actions.map((action) => {
            const count = history.filter((record) => record.recommendation.topRecommendationId === action).length;
            return <div key={action}><label>{action} · {count}</label><progress aria-label={action} max={history.length || 1} value={count} /></div>;
          })}
        </div>
        <h3>Recent assessments</h3>
      </>}
      <p className="card-subtitle">History is saved in this browser.</p>
      {history.length === 0 && <p>No assessments yet.</p>}
      {(view === 'history' ? history : history.slice(0, 5)).map((record) => (
        <div className="history-row" key={record.id}>
          <span><strong>{record.name}</strong> · {record.recommendation.options[0].title}<br />
            {new Date(record.date).toLocaleString()}</span>
          <div className="history-actions">
            <button className="btn btn-secondary" onClick={() => onOpen(record)}>View report</button>
            {view === 'history' && (pending === record.id
              ? <><button className="btn btn-secondary" onClick={() => {onDelete(record.id); setPending(null);}}>Confirm delete</button>
                <button className="btn btn-secondary" onClick={() => setPending(null)}>Cancel</button></>
              : <button className="btn btn-secondary" onClick={() => setPending(record.id)}>Delete</button>)}
          </div>
        </div>
      ))}
    </section>
  );
}
