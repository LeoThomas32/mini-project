import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';

const DAMAGE_OPTIONS = [
  { id: 'no_visible_damage', title: 'No Visible Damage', laptopOnly: false },
  { id: 'cracked_screen', title: 'Cracked or Shattered Screen', laptopOnly: false },
  { id: 'display_defect', title: 'Display Lines / Dead Pixels', laptopOnly: false },
  { id: 'casing_damage', title: 'Scratches, Scuffs, or Dents', laptopOnly: false },
  { id: 'keyboard_hinge_damage', title: 'Missing Keys / Broken Hinge', laptopOnly: true },
  { id: 'swollen_battery', title: 'Swollen / Bulging Battery Frame', laptopOnly: false },
  { id: 'liquid_or_burn', title: 'Stains, Corrosion, or Burn Marks', laptopOnly: false },
];

const POWER_OPTIONS = [
  {
    id: 'yes_normal',
    title: 'Turns on & boots normally',
    desc: 'Reaches the home screen or desktop without errors',
  },
  {
    id: 'yes_glitchy',
    title: 'Turns on, but with glitches',
    desc: 'Freezes, restarts, blue-screens, or shows boot errors',
  },
  {
    id: 'lights_no_display',
    title: 'Lights / fans turn on, no display',
    desc: 'You hear fans or see LEDs/vibrations, but the screen stays blank',
  },
  {
    id: 'no_power',
    title: 'Won’t turn on at all',
    desc: 'No lights, sound, vibration, or charging response',
  },
];

const BATTERY_OPTIONS = [
  { id: 'good', title: 'Several hours / normal', desc: 'Easily holds a charge away from the outlet' },
  { id: 'moderate', title: '2–4 hours', desc: 'Shorter than new, still usable on battery' },
  { id: 'poor', title: 'Under 1–2 hours', desc: 'Drains fast or drops suddenly' },
  { id: 'plugged_only', title: 'Only works plugged in', desc: 'Shuts off immediately when unplugged' },
  { id: 'dead_or_swollen', title: 'Won’t charge or battery swollen', desc: 'Zero charge, hot battery, or bulging case' },
  { id: 'unknown', title: 'Not sure', desc: 'Unable to test battery runtime right now' },
];

const AGE_OPTIONS = [
  { id: 'under_2', title: 'Under 2 years', desc: 'Fairly recent model' },
  { id: '2_to_4', title: '2–4 years', desc: 'Mid-life hardware' },
  { id: '4_to_6', title: '4–6 years', desc: 'Older generation' },
  { id: 'over_6', title: '6+ years', desc: 'Legacy hardware' },
  { id: 'unknown', title: 'Not sure', desc: 'Approximate age unknown' },
];

function getProblemOptions(deviceType) {
  return [
    { id: 'none', label: 'No functional issues noticed' },
    { id: 'slow_performance', label: 'Very slow / freezing' },
    { id: 'overheating', label: deviceType === 'laptop' ? 'Overheating / loud fan' : 'Overheating quickly' },
    { id: 'charging_port', label: 'Loose or faulty charging port' },
    {
      id: 'touch_or_input_broken',
      label: deviceType === 'laptop' ? 'Keyboard or trackpad unresponsive' : 'Touchscreen / buttons unresponsive',
    },
    { id: 'camera_audio_wifi', label: 'Speaker, mic, camera, or Wi-Fi issue' },
    { id: 'liquid_spill', label: 'Previous liquid spill / water exposure' },
    { id: 'storage_full', label: 'Storage nearly full / OS errors' },
    { id: 'random_shutdowns', label: 'Random shutdowns or restarts' },
  ];
}

export default function FollowUpQuestionsStep({
  deviceType,
  deviceClass,
  answers,
  confirmedDamages,
  onToggleDamage,
  canSubmit,
  submitting,
  submitError,
  onUpdateAnswer,
  onToggleProblem,
  onBack,
  onSubmit,
}) {
  const problemOptions = getProblemOptions(deviceType);
  const headingDevice =
    deviceType === 'laptop'
      ? 'Laptop'
      : deviceType === 'smartphone'
      ? 'Smartphone'
      : deviceClass || 'Electronic Device';

  return (
    <div className="card">
      <h2 className="card-title">
        2. Describe the Device Condition ({headingDevice})
      </h2>
      <p className="card-subtitle">
        Choose an answer in each section. Add a description if you have more details.
      </p>

      <div className="question-block">
        <h3 className="question-title">Device details</h3>
        <div className="lifecycle-fields">
          {[
            ['brand', 'Brand', 'text'], ['modelName', 'Model', 'text'],
            ['ageYears', 'Age in years', 'number'], ['purchaseYear', 'Purchase year', 'number'],
            ['batteryPercent', 'Battery health (%)', 'number'], ['repairCost', 'Repair estimate (INR)', 'number'],
            ['currentValue', 'Current resale estimate (INR)', 'number'], ['repairedValue', 'Resale estimate after repair (INR)', 'number'],
          ].map(([key, label, type]) => (
            <label key={key}>{label}
              <input type={type} min={type === 'number' ? 0 : undefined} max={key === 'batteryPercent' ? 100 : undefined}
                value={answers[key] ?? ''} onChange={(event) => onUpdateAnswer(key, event.target.value)} />
            </label>
          ))}
          {[
            ['usageFrequency', 'Usage frequency', ['Daily', 'Weekly', 'Occasional', 'Unused']],
            ['repairHistory', 'Previous repairs', ['none', 'once', 'multiple']],
            ['assessmentReason', 'Reason for assessment', ['Damaged', 'Old device', 'Upgrading', 'No longer needed', 'Considering selling', 'Other']],
            ['preferredAction', 'Preferred action', ['repair', 'reuse', 'resell', 'donate', 'recycle']],
          ].map(([key, label, values]) => (
            <label key={key}>{label}
              <select value={answers[key] ?? ''} onChange={(event) => onUpdateAnswer(key, event.target.value)}>
                <option value="">Optional</option>
                {values.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">What visible damage do you see?</h3>
        <p className="question-hint">Select all that apply, or choose No Visible Damage.</p>
        <div className="chip-group">
          {DAMAGE_OPTIONS.filter((opt) => !opt.laptopOnly || deviceType === 'laptop').map((opt) => (
            <button key={opt.id} type="button"
              className={`chip ${confirmedDamages.includes(opt.id) ? 'selected' : ''}`}
              aria-pressed={confirmedDamages.includes(opt.id)}
              onClick={() => onToggleDamage(opt.id)}>
              {opt.title}
            </button>
          ))}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">Does the device turn on?</h3>
        <p className="question-hint">Choose the option that best matches what happens when you press the power button.</p>
        <div className="radio-grid">
          {POWER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`radio-card ${answers.powersOn === opt.id ? 'selected' : ''}`}
              onClick={() => onUpdateAnswer('powersOn', opt.id)}
            >
              <div>
                <strong>{opt.title}</strong>
                <span>{opt.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">How long does the battery last on a charge?</h3>
        <p className="question-hint">Battery condition strongly affects portability, safety, and repair cost.</p>
        <div className="radio-grid">
          {BATTERY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`radio-card ${answers.batteryLife === opt.id ? 'selected' : ''}`}
              onClick={() => onUpdateAnswer('batteryLife', opt.id)}
            >
              <div>
                <strong>{opt.title}</strong>
                <span>{opt.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">What problems have you noticed?</h3>
        <p className="question-hint">Select all symptoms that apply.</p>
        <div className="chip-group">
          {problemOptions.map((prob) => {
            const active = answers.observedProblems.includes(prob.id);
            return (
              <button
                key={prob.id}
                type="button"
                className={`chip ${active ? 'selected' : ''}`}
                onClick={() => onToggleProblem(prob.id)}
              >
                {prob.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">Roughly how old is the device?</h3>
        <p className="question-hint">Age helps estimate whether repair costs make sense compared to replacement.</p>
        <div className="radio-grid">
          {AGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`radio-card ${answers.deviceAge === opt.id ? 'selected' : ''}`}
              onClick={() => onUpdateAnswer('deviceAge', opt.id)}
            >
              <div>
                <strong>{opt.title}</strong>
                <span>{opt.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="question-block">
        <h3 className="question-title">Any other details you noticed? (Optional)</h3>
        <p className="question-hint">For example: dropped yesterday, specific error message, or already replaced a part.</p>
        <textarea
          className="textarea"
          placeholder="Optional notes about what happened or what you've tried..."
          value={answers.ownerNotes}
          onChange={(e) => onUpdateAnswer('ownerNotes', e.target.value)}
        />
      </div>

      {submitError && (
        <div className="alert alert-danger" style={{ marginTop: 14 }}>
          {submitError}
        </div>
      )}

      <div className="actions-row">
        <button type="button" className="btn btn-secondary" onClick={onBack} disabled={submitting}>
          <ArrowLeft size={17} />
          Back to Photo
        </button>
        <button type="button" className="btn btn-primary" onClick={onSubmit} disabled={submitting || !canSubmit}>
          {submitting ? (
            <>
              <Loader2 size={17} className="spinner" />
              Evaluating Options…
            </>
          ) : (
            <>
              See Recommendation
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
