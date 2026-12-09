import { Check } from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Upload & Scan Photo' },
  { id: 2, label: 'Follow-up Questions' },
  { id: 3, label: 'Options & Explanation' },
];

export default function StepIndicator({ currentStep }) {
  return (
    <nav className="stepper" aria-label="Assessment steps">
      {STEPS.map((step) => {
        const isDone = currentStep > step.id;
        const isActive = currentStep === step.id;
        return (
          <div
            key={step.id}
            className={`step-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
          >
            <span className="step-num">
              {isDone ? <Check size={14} strokeWidth={3} /> : step.id}
            </span>
            <span>{step.label}</span>
          </div>
        );
      })}
    </nav>
  );
}
