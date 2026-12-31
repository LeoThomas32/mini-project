import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Cpu,
  Laptop,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  UploadCloud,
} from 'lucide-react';

const DAMAGE_OPTIONS = [
  { id: 'no_visible_damage', title: 'No Visible Damage', laptopOnly: false },
  { id: 'cracked_screen', title: 'Cracked or Shattered Screen', laptopOnly: false },
  { id: 'display_defect', title: 'Display Lines / Dead Pixels', laptopOnly: false },
  { id: 'casing_damage', title: 'Scratches, Scuffs, or Dents', laptopOnly: false },
  { id: 'keyboard_hinge_damage', title: 'Missing Keys / Broken Hinge', laptopOnly: true },
  { id: 'swollen_battery', title: 'Swollen / Bulging Battery Frame', laptopOnly: false },
  { id: 'liquid_or_burn', title: 'Stains, Corrosion, or Burn Marks', laptopOnly: false },
];

export default function PhotoUploadStep({
  previewUrl,
  analyzing,
  analysisError,
  imageAnalysis,
  confirmedDamages,
  onSelectFile,
  onToggleDamage,
  onContinue,
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer?.files);
  };

  const isIdentified = Boolean(imageAnalysis?.identified);
  const deviceType = imageAnalysis?.deviceType || 'unknown';
  const visibleDamageChoices = DAMAGE_OPTIONS.filter(
    (opt) => !opt.laptopOnly || deviceType === 'laptop'
  );

  const laptopPct = Math.round((imageAnalysis?.deviceScores?.laptop || 0) * 100);
  const phonePct = Math.round((imageAnalysis?.deviceScores?.smartphone || 0) * 100);
  const otherPct = Math.round((imageAnalysis?.deviceScores?.other || 0) * 100);

  return (
    <div className="card">
      <h2 className="card-title">1. Upload a Photo of Your Device</h2>
      <p className="card-subtitle">
        Your trained MobileNetV2 model identifies the device from the uploaded photo. If the model cannot reliably
        recognize the object, it reports <strong>Unidentified</strong>.
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!previewUrl ? (
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="dropzone-icon">
            <UploadCloud size={24} />
          </div>
          <h3>Drag &amp; drop a photo here, or click to browse</h3>
          <p>Supports JPG, PNG, and WebP up to 25 MB.</p>
        </div>
      ) : (
        <div className="split-grid">
          <div>
            <div className="preview-box">
              <img src={previewUrl} alt="Uploaded device preview" />
              <div className="preview-actions">
                <span>Uploaded photo</span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                >
                  <RefreshCw size={14} />
                  Change photo
                </button>
              </div>
            </div>
          </div>

          <div className="detection-box">
            {analyzing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 0' }}>
                <Loader2 size={20} className="spinner" color="var(--primary)" />
                <div>
                  <strong>Running your trained model…</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Classifying image with MobileNetV2 (`device_classifier`).
                  </div>
                </div>
              </div>
            )}

            {analysisError && (
              <div className="alert alert-danger" style={{ marginBottom: 0 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Analysis error:</strong> {analysisError}
                </div>
              </div>
            )}

            {!analyzing && imageAnalysis && !isIdentified && (
              <>
                <div className="detection-header">
                  <div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>
                      Trained Model Result
                    </span>
                    <strong
                      style={{
                        fontSize: '1.1rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        color: 'var(--danger-text)',
                      }}
                    >
                      <ShieldAlert size={19} />
                      Unidentified
                    </strong>
                  </div>
                  <span className="badge badge-poor">
                    Top Confidence: {imageAnalysis.confidencePct}%
                  </span>
                </div>

                <div className="alert alert-danger">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Unidentified:</strong> {imageAnalysis.error}
                    <div style={{ fontSize: '0.82rem', marginTop: 6 }}>
                      Required: confidence ≥ {imageAnalysis.thresholds?.confidencePct ?? 65}% and margin ≥{' '}
                      {imageAnalysis.thresholds?.marginPct ?? 20}% (got {imageAnalysis.confidencePct}% confidence,{' '}
                      {imageAnalysis.marginPct}% margin).
                    </div>
                  </div>
                </div>

                {imageAnalysis.topPredictions?.length > 0 && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <strong>Closest classes:</strong>{' '}
                    {imageAnalysis.topPredictions
                      .map((p) => `${p.deviceClass} (${p.confidencePct}%)`)
                      .join(' · ')}
                  </div>
                )}
              </>
            )}

            {!analyzing && imageAnalysis && isIdentified && (
              <>
                <div className="detection-header">
                  <div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>
                      Trained Model Prediction
                    </span>
                    <strong style={{ fontSize: '1.08rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {deviceType === 'laptop' && <Laptop size={18} />}
                      {deviceType === 'smartphone' && <Smartphone size={18} />}
                      {deviceType === 'other_electronic' && <Cpu size={18} />}
                      {imageAnalysis.deviceClass}
                    </strong>
                  </div>
                  <span className="badge badge-primary">
                    Confidence: {imageAnalysis.confidencePct}%
                  </span>
                </div>

                {imageAnalysis.screenDamage && (
                  <p><strong>Screen condition</strong> &middot; {imageAnalysis.screenDamage}.
                    {' '}Check the front glass in good light to confirm.</p>
                )}

                {imageAnalysis.topPredictions?.length > 0 && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                    <strong>Top matches:</strong>{' '}
                    {imageAnalysis.topPredictions
                      .map((p) => `${p.deviceClass} (${p.confidencePct}%)`)
                      .join(' · ')}{' '}
                    · Margin: {imageAnalysis.marginPct}%
                  </div>
                )}

                <div className="score-bars" aria-label="Device classification probabilities">
                  <div className="score-row">
                    <span>Laptop</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${laptopPct}%` }} />
                    </div>
                    <span>{laptopPct}%</span>
                  </div>
                  <div className="score-row">
                    <span>Mobile</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${phonePct}%` }} />
                    </div>
                    <span>{phonePct}%</span>
                  </div>
                  <div className="score-row">
                    <span>Other classes</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${otherPct}%`, background: '#94a3b8' }} />
                    </div>
                    <span>{otherPct}%</span>
                  </div>
                </div>

                <span className="section-label">
                  Confirm visible damage or select No Visible Damage to continue
                </span>
                <div className="chip-group">
                  {visibleDamageChoices.map((opt) => {
                    const active = confirmedDamages.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`chip ${active ? 'selected' : ''}`}
                        aria-pressed={active}
                        onClick={() => onToggleDamage(opt.id)}
                      >
                        {opt.title}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="actions-row">
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {!imageAnalysis
            ? 'Step 1 of 3 · Upload a photo to identify the device'
            : isIdentified
            ? `Identified as ${imageAnalysis.deviceClass} — continue to follow-up questions`
            : 'Upload a clearer photo of an electronic device to continue'}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!isIdentified || analyzing || confirmedDamages.length === 0}
          onClick={onContinue}
        >
          Continue to Questions
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
