import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateRecommendations } from '../recommendationEngine.js';

test('evaluates all 5 lifecycle options with explanations and disclaimer', () => {
  const result = evaluateRecommendations({
    imageAnalysis: {
      deviceType: 'smartphone',
      detectedDamages: [{ id: 'cracked_screen', title: 'Cracked or Shattered Screen', score: 0.42 }],
    },
    answers: {
      confirmedDeviceType: 'smartphone',
      confirmedDamages: ['cracked_screen'],
      powersOn: 'yes_normal',
      batteryLife: 'good',
      deviceAge: 'under_2',
      observedProblems: ['none'],
    },
  });

  assert.equal(result.options.length, 5);
  const ids = result.options.map((o) => o.id).sort();
  assert.deepEqual(ids, ['donate', 'recycle', 'repair', 'resell', 'reuse']);
  assert.equal(result.topRecommendationId, 'repair');
  assert.match(result.disclaimer, /not a professional/i);
  assert.ok(result.options[0].reasons.length > 0);
});

test('flags safety alert and prioritizes recycle for swollen battery', () => {
  const result = evaluateRecommendations({
    imageAnalysis: {
      deviceType: 'laptop',
      detectedDamages: [{ id: 'swollen_battery', title: 'Possible Swollen / Bulging Frame', score: 0.5 }],
    },
    answers: {
      confirmedDeviceType: 'laptop',
      confirmedDamages: ['swollen_battery'],
      powersOn: 'no_power',
      batteryLife: 'dead_or_swollen',
      deviceAge: 'over_6',
      observedProblems: ['random_shutdowns'],
    },
  });

  assert.ok(result.safetyAlerts.length > 0);
  assert.equal(result.topRecommendationId, 'recycle');
  const resell = result.options.find((o) => o.id === 'resell');
  assert.equal(resell.tierLevel, 'poor');
});

test('suggests reuse or resell for clean working older laptop on AC power', () => {
  const result = evaluateRecommendations({
    imageAnalysis: {
      deviceType: 'laptop',
      detectedDamages: [{ id: 'no_visible_damage', title: 'No Major Visible Damage', score: 0.6 }],
    },
    answers: {
      confirmedDeviceType: 'laptop',
      confirmedDamages: ['no_visible_damage'],
      powersOn: 'yes_normal',
      batteryLife: 'plugged_only',
      deviceAge: '4_to_6',
      observedProblems: ['slow_performance'],
    },
  });

  assert.ok(['reuse', 'repair'].includes(result.topRecommendationId));
  const reuse = result.options.find((o) => o.id === 'reuse');
  assert.ok(reuse.score >= 60);
  assert.ok(reuse.reasons.some((r) => r.source === 'Your Answers'));
  assert.ok(reuse.reasons.some((r) => r.source === 'Your Answers'));
});

test('handles other trained classes like Battery with recycle priority', () => {
  const result = evaluateRecommendations({
    imageAnalysis: {
      deviceType: 'other_electronic',
      trainedPrediction: { deviceClass: 'Battery' },
      detectedDamages: [{ id: 'no_visible_damage', title: 'No Major Visible Damage', score: 0.7 }],
    },
    answers: {
      confirmedDeviceType: 'other_electronic',
      confirmedDeviceClass: 'Battery',
      confirmedDamages: ['no_visible_damage'],
      powersOn: 'no_power',
      batteryLife: 'dead_or_swollen',
      deviceAge: '4_to_6',
      observedProblems: ['none'],
    },
  });

  assert.equal(result.topRecommendationId, 'recycle');
  assert.ok(result.safetyAlerts.length > 0);
});


test('uses reported cracks in notes as damage evidence', () => {
  const imageAnalysis = { deviceType: 'smartphone', deviceClass: 'Mobile' };
  const answers = { powersOn: 'yes_normal', batteryLife: 'good', deviceAge: '2_to_4',
    observedProblems: ['none'], confirmedDamages: ['no_visible_damage'] };
  const assess = (ownerNotes) => evaluateRecommendations({ imageAnalysis, answers: { ...answers, ownerNotes } });
  const repair = (result) => result.options.find((option) => option.id === 'repair');
  assert.ok(repair(assess('The screen is cracked.')).score > repair(assess('')).score);
  assert.equal(repair(assess('The screen is not cracked.')).score, repair(assess('')).score);
});
