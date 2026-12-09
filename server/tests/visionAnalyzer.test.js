import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { analyzeDeviceImage } from '../visionAnalyzer.js';

test('returns Unidentified for blank image', async () => {
  const blankPng = await sharp({
    create: { width: 224, height: 224, channels: 3, background: { r: 120, g: 120, b: 120 } },
  })
    .png()
    .toBuffer();

  const res = await analyzeDeviceImage(blankPng);
  assert.equal(res.identified, false);
  assert.equal(res.status, 'Unidentified');
  assert.equal(res.deviceClass, 'Unidentified');
});

test('handles grayscale 1-channel image cleanly without NaN scores', async () => {
  const grayPng = await sharp({
    create: { width: 300, height: 600, channels: 3, background: { r: 100, g: 100, b: 100 } },
  })
    .grayscale()
    .png()
    .toBuffer();

  const res = await analyzeDeviceImage(grayPng);
  assert.equal(Number.isFinite(res.confidence), true);
  assert.equal(Number.isFinite(res.deviceScores.smartphone), true);
  assert.equal(Number.isFinite(res.deviceScores.laptop), true);
});
