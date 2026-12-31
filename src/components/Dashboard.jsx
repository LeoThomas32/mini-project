import { ArrowUpRight, ClipboardList, HeartHandshake, Leaf, Recycle, Repeat2, Tag, Wrench } from 'lucide-react';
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
  const actions = { repair: Wrench, reuse: Repeat2, resell: Tag, donate: HeartHandshake, recycle: Recycle };
  const average = history.length
    ? Math.round(history.reduce((sum, record) => sum + record.recommendation.assessment.sustainability, 0) / history.length)
    : null;
  return (
    <div className="lifecycle-dashboard">
      {view !== 'history' && <>
        <section className="dashboard-hero">
          <div className="hero-content">
            <h2>Give your tech a <em>second life.</em></h2>
            <p>Find out whether to repair, reuse, sell, donate, or recycle your device.</p>
            <button className="btn hero-button" onClick={onStart}>Get a recommendation <ArrowUpRight size={19} /></button>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit hero-orbit-outer" />
            <div className="hero-orbit hero-orbit-inner" />
            <div className="hero-core"><Recycle strokeWidth={1.15} /></div>
            <span className="hero-satellite satellite-repair"><Wrench size={23} /></span>
            <span className="hero-satellite satellite-reuse"><Repeat2 size={25} /></span>
            <span className="hero-satellite satellite-leaf"><Leaf size={24} /></span>
          </div>
        </section>
        <div className="dashboard-stats">
          <div><ClipboardList size={21} /><strong>{history.length}</strong><span>Devices assessed</span></div>
          <div><Leaf size={21} /><strong>{average ?? '—'}</strong><span>Average sustainability score</span></div>
        </div>
        <section className="card dashboard-outcomes">
          <h3>Assessment outcomes</h3>
          <div className="lifecycle-grid">
            {Object.entries(actions).map(([action, Icon]) => {
              const count = history.filter((record) => record.recommendation.topRecommendationId === action).length;
              return <div key={action}>
                <div className="outcome-top"><Icon size={17} /><strong>{count}</strong></div>
                <label>{action}</label>
                <progress aria-label={action} max={history.length || 1} value={count} />
              </div>;
            })}
          </div>
        </section>
      </>}
      <section className="card dashboard-history">
        <h2 className="card-title">{view === 'history' ? 'Assessment history' : 'Recent assessments'}</h2>
        <p className="card-subtitle">History is saved in this browser.</p>
        {history.length === 0 && <p className="dashboard-empty"><ClipboardList size={19} /> No assessments yet</p>}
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
    </div>
  );
}
