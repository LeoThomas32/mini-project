import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { QUICK_DEVICES } from '../../src/quickDevices.js';
import { quickAssessmentAnswers } from '../quickAssessment.js';
import { evaluateRecommendations } from '../recommendationEngine.js';

const trained = JSON.parse(readFileSync(new URL('../../lifecycle_app/lifecycle_app/class_names.json', import.meta.url)));
const assess = (deviceClass, answers) => evaluateRecommendations({
  imageAnalysis: { deviceClass, identified: true, manuallyIdentified: true,
    deviceType: deviceClass === 'Mobile' ? 'smartphone' : deviceClass === 'Laptop' ? 'laptop' : 'other_electronic' },
  answers: { quickAssessment: true, ...answers },
});

test('all 18 trained categories offer dedicated issue choices and a result without extra answers', () => {
  assert.deepEqual(Object.keys(QUICK_DEVICES).sort(), trained.filter((id) => id !== 'Unknown').sort());
  for (const [category, [, issues]] of Object.entries(QUICK_DEVICES)) {
    assert.ok(issues.length >= 3);
    for (const { id } of issues) {
      const result = assess(category, { quickIssue: id });
      assert.equal(result.options[0].id, result.topRecommendationId);
      assert.equal(result.options.length, 5);
    }
  }
});

test('free-text damage and selected faults influence quick results', () => {
  assert.equal(assess('Mobile', { ownerNotes: 'The screen is cracked.' }).topRecommendationId, 'repair');
  assert.equal(assess('Air-Conditioner', { quickIssue: 'poor_cooling' }).topRecommendationId, 'repair');
  assert.equal(assess('Battery', { quickIssue: 'swollen_battery' }).topRecommendationId, 'recycle');
  assert.equal(quickAssessmentAnswers({ ownerNotes: 'The screen is not cracked.' }, 'Mobile').confirmedDamages.length, 0);
  assert.equal(quickAssessmentAnswers({ ownerNotes: 'It will not start.' }, 'Laptop').powersOn, 'no_power');
});

test('multiple selected issues reach scoring and No problems cannot override them', () => {
  const quickIssues = ['cracked_screen', 'short_battery_life', 'none'];
  const answers = quickAssessmentAnswers({ quickIssues }, 'Mobile');
  assert.deepEqual(answers.confirmedDamages, ['cracked_screen']);
  assert.deepEqual(answers.observedProblems, ['cracked_screen', 'short_battery_life']);
  assert.equal(answers.batteryLife, 'poor');
  const result = assess('Mobile', { quickIssues });
  assert.ok(result.options.find(({ id }) => id === 'repair').reasons.some(({ text }) => /battery/i.test(text)));
});
