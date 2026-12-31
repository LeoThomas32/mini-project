import { deviceProfile, hasBatteryQuestions } from '../deviceProfile.js';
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

const AGE_OPTIONS = [
  { id: 'under_2', title: 'Under 2 years', desc: 'Fairly recent model' },
  { id: '2_to_4', title: '2–4 years', desc: 'Mid-life hardware' },
  { id: '4_to_6', title: '4–6 years', desc: 'Older generation' },
  { id: 'over_6', title: '6+ years', desc: 'Legacy hardware' },
  { id: 'unknown', title: 'Not sure', desc: 'Approximate age unknown' },
];

const DEVICE_QUESTIONS = {
  ac: ['What is wrong with the air conditioner?', [
    ['poor_cooling', 'Little or no cooling'], ['water_leak', 'Water leaks from the unit'],
    ['unusual_noise', 'Unusual noise or vibration'], ['touch_or_input_broken', 'Controls or remote unresponsive'],
  ]],
  refrigerator: ['How is the refrigerator performing?', [
    ['poor_cooling', 'Not keeping food cold'], ['water_leak', 'Water pooling or leaking'],
    ['seal_damage', 'Door does not seal'], ['unusual_noise', 'Unusual motor noise'],
  ]],
  'washing machine': ['What happens during a wash cycle?', [
    ['water_leak', 'Water leaks'], ['cycle_failure', 'Does not drain or spin'],
    ['unusual_noise', 'Excessive vibration or noise'], ['touch_or_input_broken', 'Cycle controls unresponsive'],
  ]],
  microwave: ['What problem do you notice during normal use?', [
    ['heating_failure', 'Food does not heat properly'], ['seal_damage', 'Door does not latch properly'],
    ['touch_or_input_broken', 'Timer or controls unresponsive'], ['unusual_noise', 'Unusual noise'],
  ]],
  printer: ['What happens when you try to print?', [
    ['paper_feed', 'Paper jams or fails to feed'], ['print_quality', 'Faded, streaked, or blank prints'],
    ['camera_audio_wifi', 'Computer cannot connect to printer'], ['touch_or_input_broken', 'Controls unresponsive'],
  ]],
  display: ['What happens when you connect a video source?', [
    ['no_signal', 'No picture or input signal'], ['picture_fault', 'Picture flickers or has incorrect colors'],
    ['random_shutdowns', 'Display turns itself off'], ['touch_or_input_broken', 'Buttons or remote unresponsive'],
  ]],
  keyboard: ['How does the keyboard respond when typing?', [
    ['touch_or_input_broken', 'Missing input, stuck keys, or repeated keystrokes'], ['camera_audio_wifi', 'Connection drops'],
  ]],
  mouse: ['How does the mouse respond when used?', [
    ['touch_or_input_broken', 'Clicks, scrolling, or pointer tracking fail'], ['camera_audio_wifi', 'Connection drops'],
  ]],
  headphones: ['How do the headphones sound and connect?', [
    ['camera_audio_wifi', 'One side is silent, audio cuts out, or pairing fails'], ['touch_or_input_broken', 'Controls or microphone fail'],
  ]],
  charger: ['What happens when you use the charger?', [
    ['charging_port', 'Charging fails or cuts out'], ['overheating', 'Charger gets unusually hot'],
  ]],
  'desktop computer': ['What happens when you start or use the computer?', [
    ['slow_performance', 'Slow startup or freezing'], ['no_signal', 'No picture on the connected display'],
    ['overheating', 'Overheating or loud fans'], ['random_shutdowns', 'Unexpected shutdowns or restarts'],
  ]],
};
const GENERAL_PROBLEMS = [
  ['touch_or_input_broken', 'Controls or inputs unresponsive'], ['random_shutdowns', 'Stops unexpectedly'],
  ['overheating', 'Overheating'], ['liquid_spill', 'Liquid exposure'],
];
const NO_PROBLEM = { id: 'none', label: 'No problems' };

function getProblemOptions(deviceType) {
  return [
    { id: 'none', label: 'No problems' },
    { id: 'short_battery_life', label: 'Battery drains quickly' },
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
  const profile = deviceProfile(deviceClass);
  const batteryQuestions = hasBatteryQuestions(deviceClass);
  const [problemQuestion, deviceProblems] = DEVICE_QUESTIONS[profile] ??
    ['What problems have you noticed?', GENERAL_PROBLEMS];
  const problemOptions = batteryQuestions ? getProblemOptions(deviceType)
    : [NO_PROBLEM, ...deviceProblems.map(([id, label]) => ({ id, label }))];
  const hasDisplay = batteryQuestions || profile === 'display';
  const damageOptions = DAMAGE_OPTIONS.filter(({ id, laptopOnly }) =>
    (!laptopOnly || profile === 'laptop') &&
    (hasDisplay || !['cracked_screen', 'display_defect'].includes(id)) &&
    (batteryQuestions || ['keyboard', 'mouse', 'headphones'].includes(profile) || deviceClass === 'Battery' || id !== 'swollen_battery'));
  const powerOptions = batteryQuestions ? POWER_OPTIONS : [
    { id: 'yes_normal', title: 'Powers on normally' },
    { id: 'yes_glitchy', title: 'Powers on intermittently' },
    { id: 'no_power', title: 'Does not power on' },
  ];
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
        <h3 className="question-title">{['keyboard', 'mouse', 'headphones', 'charger'].includes(profile)
          ? 'Does the device respond when connected?' : 'Does the device turn on?'}</h3>
        <p className="question-hint">Choose the option that best matches what happens in normal use.</p>
        <div className="radio-grid">
          {powerOptions.map((opt) => (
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
        <h3 className="question-title">{problemQuestion}</h3>
        <p className="question-hint">Select all that apply, or choose No problems.</p>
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
          {damageOptions.filter((opt) => opt.id !== 'no_visible_damage').map((opt) => (
            <button key={opt.id} type="button"
              className={`chip ${confirmedDamages.includes(opt.id) ? 'selected' : ''}`}
              aria-pressed={confirmedDamages.includes(opt.id)}
              onClick={() => onToggleDamage(opt.id)}>
              {opt.title}
            </button>
          ))}
        </div>
        <label>
          Optional details
          <textarea className="textarea" value={answers.ownerNotes}
            onChange={(event) => onUpdateAnswer('ownerNotes', event.target.value)} />
        </label>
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
