import QuickDeviceStep from './components/QuickDeviceStep.jsx';
import { quickDevice } from './quickDevices.js';
import { deviceProfile } from './deviceProfile.js';
import { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import FollowUpQuestionsStep from './components/FollowUpQuestionsStep.jsx';
import PhotoUploadStep from './components/PhotoUploadStep.jsx';
import ResultsStep from './components/ResultsStep.jsx';
import { Dashboard, loadHistory, saveHistory } from './components/Dashboard.jsx';
import StepIndicator from './components/StepIndicator.jsx';

const INITIAL_ANSWERS = {
  quickIssue: '',
  deviceAge: '',
  ownerNotes: '',
};

export default function App() {
  const [step, setStep] = useState(1);
  const [history, setHistory] = useState(loadHistory);
  const [historyError, setHistoryError] = useState('');
  const [savedReport, setSavedReport] = useState(null);
  const [modelStatus, setModelStatus] = useState({
    status: 'idle',
    modelId: 'MobileNetV2 (device_classifier.pth)',
  });

  // Step 1 state
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [showPhoto, setShowPhoto] = useState(false);

  // Step 2 state
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Step 3 state
  const [recommendation, setRecommendation] = useState(null);

  useEffect(() => {
    let active = true;
    async function checkAndWarmup() {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        if (!active) return;
        if (data?.model) {
          setModelStatus(data.model);
          if (data.model.status === 'idle') {
            await fetch('/api/warmup', { method: 'POST' });
            const poll = setInterval(async () => {
              try {
                const r = await fetch('/api/health');
                const d = await r.json();
                if (!active) {
                  clearInterval(poll);
                  return;
                }
                if (d?.model) {
                  setModelStatus(d.model);
                  if (d.model.status === 'ready' || d.model.status === 'error') {
                    clearInterval(poll);
                  }
                }
              } catch {
                clearInterval(poll);
              }
            }, 1000);
          }
        }
      } catch {
        // Backend may still be booting in dev mode
      }
    }
    checkAndWarmup();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = async (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    setAnalyzing(true);
    setAnalysisError('');
    setImageAnalysis(null);
    setRecommendation(null);
    setAnswers(INITIAL_ANSWERS);

    try {
      const formData = new FormData();
      formData.append('photo', file);

      const res = await fetch('/api/analyze-image', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to analyze uploaded photo.');
      }
      setImageAnalysis(data.analysis);
      setModelStatus((prev) => ({ ...prev, status: 'ready' }));
    } catch (err) {
      setAnalysisError(err.message || 'Image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpdateAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const chooseDevice = (category) => {
    const [deviceClass] = quickDevice(category);
    const profile = deviceProfile(deviceClass);
    setImageAnalysis({
      identified: true, deviceClass, manuallyIdentified: true,
      deviceType: profile === 'laptop' ? 'laptop'
        : deviceClass === 'Mobile' ? 'smartphone' : 'other_electronic',
    });
    setAnswers(INITIAL_ANSWERS);
    setPreviewUrl('');
    setRecommendation(null);
    setSubmitError('');
    setAnalysisError('');
    setStep(2);
  };

  const handleSubmitAssessment = async () => {
    if (!imageAnalysis?.identified || submitting || (!answers.quickIssue && !answers.ownerNotes.trim())) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        imageAnalysis,
        answers: {
          ...answers,
          confirmedDeviceType: imageAnalysis.deviceType,
          confirmedDeviceClass: imageAnalysis.deviceClass,
          quickAssessment: true,
        },
      };
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not generate recommendations.');
      }
      setRecommendation(data.recommendation);
      updateHistory([{
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        recommendation: data.recommendation,
        name: [answers.brand, answers.modelName].filter(Boolean).join(' ') || imageAnalysis.deviceClass,
        deviceClass: imageAnalysis.deviceClass,
        deviceType: imageAnalysis.deviceType,
        confidence: imageAnalysis.confidencePct,
      }, ...history]);
      setStep(3);
    } catch (err) {
      setSubmitError(err.message || 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateHistory = (records) => {
    try {
      saveHistory(records);
      setHistory(records);
      setHistoryError('');
    } catch {
      setHistoryError('This browser could not save the assessment history.');
    }
  };

  const handleStartOver = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setSavedReport(null);
    setShowPhoto(false);
    setSubmitError('');
    setImageAnalysis(null);
    setAnalysisError('');
    setAnswers(INITIAL_ANSWERS);
    setRecommendation(null);
    setStep(1);
  };

  const statusLabel =
    modelStatus.status === 'ready'
      ? 'Trained Model Ready'
      : modelStatus.status === 'loading'
      ? 'Loading Trained Model…'
      : modelStatus.status === 'error'
      ? 'Model Load Error'
      : 'Trained Model Standby';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <Cpu size={24} />
          </div>
          <div>
            <h1>E-Waste Second-Life Advisor</h1>
            <p>Sustainable lifecycle decisions for electronics</p>
          </div>
        </div>
        <div className="offline-pill" title={modelStatus.modelId || 'MobileNetV2'}>
          <span
            className={`dot ${
              modelStatus.status === 'ready'
                ? 'ready'
                : modelStatus.status === 'loading'
                ? 'loading'
                : ''
            }`}
          />
          <span>{statusLabel}</span>
        </div>
      </header>

      <nav className="lifecycle-nav" aria-label="Main navigation">
        <button className="btn btn-secondary" aria-current={step === 0 ? 'page' : undefined} onClick={() => setStep(0)}>Dashboard</button>
        <button className="btn btn-secondary" aria-current={step >= 1 && step <= 3 && !savedReport && !(step === 1 && showPhoto) ? 'page' : undefined} onClick={handleStartOver}>New assessment</button>
        <button className="btn btn-secondary" aria-current={step === 4 || savedReport && step === 3 ? 'page' : undefined} onClick={() => setStep(4)}>History</button>
        <button className="btn btn-secondary" aria-current={step === 1 && showPhoto ? 'page' : undefined}
          onClick={() => { handleStartOver(); setShowPhoto(true); }}>Identify from photo</button>
      </nav>
      {historyError && <p role="alert">{historyError}</p>}
      {(step === 0 || step === 4) && <Dashboard history={history} view={step === 4 ? 'history' : 'dashboard'}
        onStart={handleStartOver}
        onDelete={(id) => updateHistory(history.filter((record) => record.id !== id))}
        onOpen={(record) => { setSavedReport(record); setStep(3); }} />}
      {step >= 1 && step <= 3 && <StepIndicator currentStep={step} />}

      {step === 1 && (showPhoto ? (
        <div>
          <button className="btn btn-secondary quick-back" onClick={() => setShowPhoto(false)}>Back to device list</button>
          <PhotoUploadStep previewUrl={previewUrl} analyzing={analyzing} analysisError={analysisError}
            imageAnalysis={imageAnalysis} onSelectFile={handleSelectFile}
            onContinue={() => setStep(2)} onManualCategory={chooseDevice} />
        </div>
      ) : <QuickDeviceStep onChoose={chooseDevice} />)}

      {step === 2 && (
        <FollowUpQuestionsStep
          deviceClass={imageAnalysis?.deviceClass || ''}
          answers={answers}
          submitting={submitting}
          submitError={submitError}
          onUpdateAnswer={handleUpdateAnswer}
          onBack={() => { setShowPhoto(false); setStep(1); }}
          onSubmit={handleSubmitAssessment}
        />
      )}

      {step === 3 && (
        <ResultsStep
          recommendation={savedReport?.recommendation ?? recommendation}
          previewUrl={savedReport ? undefined : previewUrl}
          confirmedDeviceType={savedReport?.deviceType || imageAnalysis?.deviceType || 'unknown'}
          confirmedDeviceClass={savedReport?.deviceClass || imageAnalysis?.deviceClass || ''}
          onEditAnswers={savedReport ? () => setStep(4) : () => setStep(2)}
          saved={Boolean(savedReport)}
          deviceName={savedReport?.name || [answers.brand, answers.modelName].filter(Boolean).join(' ')}
          confidence={savedReport ? savedReport.confidence : imageAnalysis?.confidencePct}
          onStartOver={handleStartOver}
        />
      )}
    </div>
  );
}
