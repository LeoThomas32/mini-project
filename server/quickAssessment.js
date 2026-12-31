import { quickDevice } from '../src/quickDevices.js';

const DAMAGE = new Set(['cracked_screen', 'swollen_battery', 'keyboard_hinge_damage', 'casing_damage', 'liquid_or_burn']);
const NO_POWER = /(?:won['’]?t|will not|does not|doesn['’]?t) (?:turn on|power on|start|boot)|\bno power\b/i;

// Resolve issue IDs against the selected category before they can affect scores.
export function quickAssessmentAnswers(answers, category) {
  const [, [, options]] = quickDevice(category);
  const requested = Array.isArray(answers.quickIssues) ? answers.quickIssues : [answers.quickIssue];
  const selected = options.filter(({ id }) => requested.includes(id)).map(({ id }) => id);
  const noProblems = selected.length === 0 && requested.includes('none');
  const notes = typeof answers.ownerNotes === 'string' ? answers.ownerNotes : '';
  const clauses = notes.split(/[.!?;\n]+|\bbut\b/i);
  const affirmative = clauses.filter((clause) =>
    !/\b(?:no|not|never|without|fixed|repaired|replaced)\b|n['’]t/i.test(clause));
  const described = options.filter(({ id, pattern }) => {
    if (id === 'no_power') return clauses.some((clause) => NO_POWER.test(clause));
    return affirmative.some((clause) => pattern.test(clause));
  }).map(({ id }) => id);
  // A safety-related phrase can matter even when that issue was absent from the quick choices.
  if (affirmative.some((clause) => /\b(?:(?:swollen|bulging|puffed) battery|battery (?:is )?(?:swollen|bulging|puffed))\b/i.test(clause))) {
    described.push('swollen_battery');
  }
  const issues = [...new Set([...selected, ...described, ...(noProblems ? ['none'] : [])])];
  const hasFault = issues.some((id) => id !== 'none') || Boolean(notes.trim() && issues.length === 0);
  const reportedDamage = issues.filter((id) => DAMAGE.has(id));
  return {
    ...answers,
    powersOn: issues.includes('no_power') ? 'no_power' : noProblems && !hasFault ? 'yes_normal' : 'unknown',
    confirmedDamages: noProblems && !hasFault ? ['no_visible_damage'] : reportedDamage,
    observedProblems: hasFault ? issues.filter((id) => id !== 'none') : issues,
    batteryLife: issues.includes('short_battery_life') ? 'poor' : 'unknown',
    assessmentReason: noProblems && !hasFault ? 'No longer needed' : undefined,
  };
}
