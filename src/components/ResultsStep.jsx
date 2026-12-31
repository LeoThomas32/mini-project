import RepairGuides from './RepairGuides.jsx';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HeartHandshake,
  Info,
  Printer,
  Recycle,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Tag,
  Wrench,
} from 'lucide-react';

const OPTION_ICONS = {
  repair: Wrench,
  reuse: Repeat,
  resell: Tag,
  donate: HeartHandshake,
  recycle: Recycle,
};

function renderReasonIcon(impact) {
  if (impact === 'supports') {
    return <CheckCircle2 size={15} color="#16a34a" style={{ flexShrink: 0, marginTop: 3 }} />;
  }
  if (impact === 'cautions') {
    return <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 3 }} />;
  }
  return <Info size={15} color="#64748b" style={{ flexShrink: 0, marginTop: 3 }} />;
}

export default function ResultsStep({
  recommendation,
  previewUrl,
  confirmedDeviceType,
  confirmedDeviceClass,
  onEditAnswers,
  onStartOver,
  saved,
  deviceName,
  confidence,
}) {
  if (!recommendation) return null;

  return (
    <div>
      <div className="alert alert-info" role="note">
        <Info size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Estimate Only — Not a Professional Diagnosis:</strong> {recommendation.disclaimer}
        </div>
      </div>

      {recommendation.safetyAlerts?.map((alertMsg, idx) => (
        <div key={idx} className="alert alert-danger" role="alert">
          <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Safety Notice:</strong> {alertMsg}
          </div>
        </div>
      ))}

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginBottom: 14 }}>
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Assessed device"
              style={{
                width: 78,
                height: 78,
                objectFit: 'cover',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: '#0f172a',
              }}
            />
          )}
          <div style={{ flex: 1, minWidth: 220 }}>
            <span className="badge badge-primary" style={{ marginBottom: 6 }}>
              {confirmedDeviceType === 'laptop'
                ? 'Laptop Assessment'
                : confirmedDeviceType === 'smartphone'
                ? 'Smartphone Assessment'
                : `${confirmedDeviceClass || 'Device'} Assessment`}
            </span>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              3. Recommendation &amp; Why
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              {recommendation.summary.replace(/\*\*/g, '')}
            </p>
          </div>
        </div>

        {deviceName && <p><strong>{deviceName}</strong> · User-provided device details</p>}
        {confidence !== undefined && <p>Device identification confidence · {confidence}%</p>}


        <div className="options-list">
          {recommendation.options.slice(0, 1).map((opt, idx) => {
            const Icon = OPTION_ICONS[opt.id] || Info;
            const isTop = idx === 0;
            return (
              <article key={opt.id} className={`option-card ${isTop ? 'top-pick' : ''}`}>
                <div className="option-head">
                  <div className="option-title-wrap">
                    <div className="option-icon">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3>
                        {opt.title}
                        {isTop && (
                          <span
                            style={{
                              marginLeft: 8,
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              color: 'var(--primary-text)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.03em',
                            }}
                          >
                            Top Suggestion
                          </span>
                        )}
                      </h3>
                      <p>{opt.tagline}</p>
                    </div>
                  </div>
                  <div className="option-meta">
                    <span className="score-pill">{opt.score}/100</span>
                    <span className={`badge badge-${opt.tierLevel}`}>{opt.tier}</span>
                  </div>
                </div>

                <ul className="reason-list">
                  {(recommendation.quickAssessment ? opt.reasons.slice(0, 2) : opt.reasons).map((reason, rIdx) => (
                    <li key={rIdx} className="reason-item">
                      {renderReasonIcon(reason.impact)}
                      <span className="source-tag">{reason.source}</span>
                      <span>{reason.text}</span>
                    </li>
                  ))}
                </ul>

                {opt.nextSteps?.length > 0 && (
                  <div className="next-steps">
                    <strong>Practical Next Steps</strong>
                    <ul>
                      {(recommendation.quickAssessment ? opt.nextSteps.slice(0, 1) : opt.nextSteps).map((stepText, sIdx) => (
                        <li key={sIdx}>{stepText}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {recommendation.topRecommendationId === 'repair' && <RepairGuides deviceName={deviceName} />}
        {recommendation.assessment && (
          <details className="quick-refine">
            <summary>See the assessment and all suitability scores</summary>
            <AssessmentBreakdown recommendation={recommendation} />
          </details>
        )}

        <div className="actions-row">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onEditAnswers}>
              <ArrowLeft size={16} />
              Adjust Answers
            </button>
            <button type="button" className="btn btn-secondary" onClick={onStartOver}>
              <RotateCcw size={16} />
              Scan Another Device
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} />
            Print / Save Summary
          </button>
        </div>
      </div>
    </div>
  );
}


function AssessmentBreakdown({ recommendation }) {
  const result = recommendation.assessment;
  const money = (value) => value == null ? 'Unavailable' : new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(value);
  const sustainability = result.sustainability >= 80 ? 'High'
    : result.sustainability >= 60 ? 'Moderate to high'
    : result.sustainability >= 40 ? 'Limited' : 'Low';
  return (
    <section className="assessment-breakdown">
      <h3>Analysis</h3>
      <p>Condition, repairability, life extension, and sustainability are rule-based estimates. Prices are supplied by you.</p>
      <p>Reported damage · {recommendation.reportedDamage.map((id) => id.replaceAll('_', ' ')).join(', ') || 'None reported'}</p>
      <div className="lifecycle-grid">
        {[
          ['Condition', `${result.condition}/100`],
          ['Repairability', `${result.repairability}/100`],
          ['Potential life extension after repair', result.lifeYears == null ? 'Unavailable' : `${result.lifeYears} years`],
          ['Repair estimate', money(result.cost)],
          ['Current resale estimate', money(result.current)],
          ['Resale estimate after repair', money(result.repaired)],
        ].map(([label, value]) => <div key={label}><strong>{value}</strong>{label}</div>)}
      </div>
      <h3>Sustainability · {result.sustainability}/100</h3>
      <progress aria-label="Sustainability score" value={result.sustainability} max="100" />
      <p>{sustainability} sustainability potential. Available factors are averaged using their relative weights.</p>
      <ul>{result.factors.map(({ label, value, weight }) =>
        <li key={label}>{label} ({weight}%) · {value == null ? 'Unavailable' : `${value}/100`}</li>
      )}</ul>
      <h3>Lifecycle suitability</h3>
      {recommendation.options.map((option) => (
        <div className="suitability-row" key={option.id}>
          <span>{option.title}</span>
          <progress aria-label={option.title} value={option.score} max="100" />
          <span>{option.score}/100</span>
        </div>
      ))}
    </section>
  );
}
