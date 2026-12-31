import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { quickDevice } from '../quickDevices.js';

export default function FollowUpQuestionsStep({
  deviceClass, answers, submitting, submitError, onUpdateAnswer, onBack, onSubmit,
}) {
  const [, [label, issues]] = quickDevice(deviceClass);
  const canSubmit = answers.quickIssues.length || answers.ownerNotes.trim();

  function toggleIssue(id) {
    const selected = answers.quickIssues;
    const next = selected.includes(id) ? selected.filter((value) => value !== id)
      : id === 'none' ? ['none'] : [...selected.filter((value) => value !== 'none'), id];
    onUpdateAnswer('quickIssues', next);
  }

  return (
    <form className="card quick-form" onSubmit={(event) => {
      event.preventDefault();
      if (canSubmit && !submitting) onSubmit();
    }}>
      <p className="quick-device-label">{label}</p>
      <h2 className="card-title">What issues have you noticed?</h2>
      <p className="card-subtitle">Select all that apply, or describe the problem in your own words.</p>
      <div className="radio-grid" role="group" aria-label="Reported issues">
        {[...issues, { id: 'none', label: 'It works. I no longer need it.' }].map(({ id, label: issueLabel }) => (
          <button key={id} type="button" disabled={submitting}
            className={`radio-card ${answers.quickIssues.includes(id) ? 'selected' : ''}`}
            aria-pressed={answers.quickIssues.includes(id)}
            onClick={() => toggleIssue(id)}>
            <strong>{issueLabel}</strong>
          </button>
        ))}
      </div>
      <label className="quick-notes">Describe the issue
        <textarea className="textarea" rows={2} maxLength={500} value={answers.ownerNotes}
          disabled={submitting} onChange={(event) => onUpdateAnswer('ownerNotes', event.target.value)} />
      </label>
      <details className="quick-refine">
        <summary>Add details (optional)</summary>
        <div className="lifecycle-fields">
          <label>Approximate age
            <select value={answers.deviceAge} disabled={submitting} onChange={(e) => onUpdateAnswer('deviceAge', e.target.value)}>
              <option value="">Not specified</option>
              <option value="under_2">Under 2 years</option>
              <option value="2_to_4">2–4 years</option>
              <option value="4_to_6">4–6 years</option>
              <option value="over_6">Over 6 years</option>
            </select>
          </label>
          <label>Repair quote (INR)
            <input type="number" min="0" value={answers.repairCost ?? ''} disabled={submitting}
              onChange={(e) => onUpdateAnswer('repairCost', e.target.value)} />
          </label>
          <label>Estimated resale value after repair (INR)
            <input type="number" min="0" value={answers.repairedValue ?? ''} disabled={submitting}
              onChange={(e) => onUpdateAnswer('repairedValue', e.target.value)} />
          </label>
        </div>
      </details>
      {submitError && <p role="alert" className="alert alert-danger">{submitError}</p>}
      <div className="actions-row">
        <button type="button" className="btn btn-secondary" onClick={onBack} disabled={submitting}>
          <ArrowLeft size={17} /> Change device
        </button>
        <button className="btn btn-primary" type="submit" disabled={!canSubmit || submitting}>
          {submitting ? <><Loader2 size={17} className="spinner" /> Finding a recommendation…</>
            : <>Get recommendation <ArrowRight size={17} /></>}
        </button>
      </div>
    </form>
  );
}
