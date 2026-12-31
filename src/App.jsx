import { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import FollowUpQuestionsStep from './components/FollowUpQuestionsStep.jsx';
import PhotoUploadStep from './components/PhotoUploadStep.jsx';
import ResultsStep from './components/ResultsStep.jsx';
import StepIndicator from './components/StepIndicator.jsx';

const INITIAL_ANSWERS = {
  powersOn: 'yes_normal',
  batteryLife: 'good',
  observedProblems: ['none'],
  deviceAge: '2_to_4',
  ownerNotes: '',
};

export default function App() {
  const [step, setStep] = useState(1);
  const [modelStatus, setModelStatus] = useState({
    status: 'idle',
    modelId: 'MobileNetV2 (device_classifier.pth)',
  });

  // Step 1 state
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [confirmedDamages, setConfirmedDamages] = useState([]);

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
    setConfirmedDamages([]);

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
      setConfirmedDamages(data.analysis.screenDamage === 'Possible visible crack' ? ['cracked_screen'] : []);
      setModelStatus((prev) => ({ ...prev, status: 'ready' }));
    } catch (err) {
      setAnalysisError(err.message || 'Image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleToggleDamage = (damageId) => {
    setConfirmedDamages((prev) => {
      if (damageId === 'no_visible_damage') {
        return ['no_visible_damage'];
      }
      const withoutNone = prev.filter((id) => id !== 'no_visible_damage');
      const next = withoutNone.includes(damageId)
        ? withoutNone.filter((id) => id !== damageId)
        : [...withoutNone, damageId];
      return next;
    });
  };

  const handleUpdateAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleProblem = (problemId) => {
    setAnswers((prev) => {
      if (problemId === 'none') {
        return { ...prev, observedProblems: ['none'] };
      }
      const current = prev.observedProblems.filter((p) => p !== 'none');
      const next = current.includes(problemId)
        ? current.filter((p) => p !== problemId)
        : [...current, problemId];
      return {
        ...prev,
        observedProblems: next.length > 0 ? next : ['none'],
      };
    });
  };

  const handleSubmitAssessment = async () => {
    if (!imageAnalysis?.identified) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        imageAnalysis,
        answers: {
          ...answers,
          confirmedDeviceType: imageAnalysis.deviceType,
          confirmedDeviceClass: imageAnalysis.deviceClass,
          confirmedDamages,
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
      setStep(3);
    } catch (err) {
      setSubmitError(err.message || 'Evaluation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartOver = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setImageAnalysis(null);
    setAnalysisError('');
    setConfirmedDamages([]);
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
            <h1>Device Triage Advisor</h1>
            <p>Repair, Reuse, Resell, Donate, or Recycle — powered by your trained device classifier</p>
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

      <StepIndicator currentStep={step} />

      {step === 1 && (
        <PhotoUploadStep
          previewUrl={previewUrl}
          analyzing={analyzing}
          analysisError={analysisError}
          imageAnalysis={imageAnalysis}
          confirmedDamages={confirmedDamages}
          onSelectFile={handleSelectFile}
          onToggleDamage={handleToggleDamage}
          onContinue={() => setStep(2)}
        />
      )}

      {step === 2 && (
        <FollowUpQuestionsStep
          deviceType={imageAnalysis?.deviceType || 'unknown'}
          deviceClass={imageAnalysis?.deviceClass || ''}
          answers={answers}
          submitting={submitting}
          submitError={submitError}
          onUpdateAnswer={handleUpdateAnswer}
          onToggleProblem={handleToggleProblem}
          onBack={() => setStep(1)}
          onSubmit={handleSubmitAssessment}
        />
      )}

      {step === 3 && (
        <ResultsStep
          recommendation={recommendation}
          previewUrl={previewUrl}
          confirmedDeviceType={imageAnalysis?.deviceType || 'unknown'}
          confirmedDeviceClass={imageAnalysis?.deviceClass || ''}
          onEditAnswers={() => setStep(2)}
          onStartOver={handleStartOver}
        />
      )}
    </div>
  );
}
