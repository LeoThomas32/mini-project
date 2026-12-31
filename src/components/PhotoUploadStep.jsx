import { MANUAL_DEVICES } from '../deviceProfile.js';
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



export default function PhotoUploadStep({

  previewUrl,

  analyzing,

  analysisError,

  imageAnalysis,

  onSelectFile,

  onContinue,
  onManualCategory,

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



  const isIdentified = Boolean(imageAnalysis?.identified && !imageAnalysis.manuallyIdentified);

  const deviceType = imageAnalysis?.deviceType || 'unknown';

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



            {!analyzing && imageAnalysis && !imageAnalysis.manuallyIdentified && !isIdentified && (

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



                </>

            )}

          </div>

        </div>

      )}



      {!analyzing && (
        <form className="lifecycle-fields" onSubmit={(event) => {
          event.preventDefault();
          const category = new FormData(event.currentTarget).get('manualDevice').trim();
          if (category) onManualCategory(category);
        }}>
          <label>Enter device manually
            <input name="manualDevice" list="device-categories" required maxLength={80}
              placeholder="Choose or type a device, e.g. Air Conditioner"
              defaultValue={imageAnalysis?.manuallyIdentified ? imageAnalysis.deviceClass : ''} />
            <datalist id="device-categories">
              {MANUAL_DEVICES.map((category) => <option key={category} value={category} />)}
            </datalist>
          </label>
          <button className="btn btn-secondary" type="submit">Continue without photo identification</button>
        </form>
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

          disabled={!isIdentified || analyzing}

          onClick={onContinue}

        >

          Continue to Questions

          <ArrowRight size={17} />

        </button>

      </div>

    </div>

  );

}
