import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ort from 'onnxruntime-node';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

// Trained MobileNetV2 classifier provided in lifecycle_app/lifecycle_app/
const TRAINED_APP_DIR = path.join(PROJECT_ROOT, 'lifecycle_app', 'lifecycle_app');
const TRAINED_ONNX_PATH = path.join(TRAINED_APP_DIR, 'device_classifier_tuned.onnx');
const TRAINED_CLASSES_PATH = path.join(TRAINED_APP_DIR, 'class_names.json');

// Primary thresholds (matching app.py) + dominant-winner fallback for real-world photos
// where background/aspect/screen content spreads probability across similar classes.
export const CONFIDENCE_THRESHOLD = 0.65;
export const MARGIN_THRESHOLD = 0.20;
export const DOMINANT_CONFIDENCE_THRESHOLD = 0.45;
export const DOMINANT_MARGIN_THRESHOLD = 0.18;

const IMAGENET_MEAN = [0.485, 0.456, 0.406];
const IMAGENET_STD = [0.229, 0.224, 0.225];

let sessionPromise = null;
let classNamesCache = null;

let modelLoadState = {
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  modelId: 'MobileNetV2 (fine-tuned device classifier)',
  modelPath: TRAINED_ONNX_PATH,
  available: fs.existsSync(TRAINED_ONNX_PATH) && fs.existsSync(TRAINED_CLASSES_PATH),
  error: null,
};

export function getModelStatus() {
  return { ...modelLoadState };
}

export function getClassNames() {
  if (!classNamesCache) {
    classNamesCache = JSON.parse(fs.readFileSync(TRAINED_CLASSES_PATH, 'utf-8'));
  }
  return classNamesCache;
}

export async function getTrainedSession() {
  if (!sessionPromise) {
    if (!fs.existsSync(TRAINED_ONNX_PATH) || !fs.existsSync(TRAINED_CLASSES_PATH)) {
      const errMsg = 'Trained model files not found in lifecycle_app/lifecycle_app/.';
      modelLoadState = { ...modelLoadState, status: 'error', error: errMsg };
      throw new Error(errMsg);
    }

    modelLoadState = { ...modelLoadState, status: 'loading', error: null };
    sessionPromise = ort.InferenceSession.create(TRAINED_ONNX_PATH)
      .then((session) => {
        modelLoadState = { ...modelLoadState, status: 'ready', error: null };
        return session;
      })
      .catch((err) => {
        modelLoadState = {
          ...modelLoadState,
          status: 'error',
          error: err?.message || String(err),
        };
        sessionPromise = null;
        throw err;
      });
  }
  return sessionPromise;
}

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > max) max = logits[i];
  }
  const exps = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - max);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < logits.length; i++) {
    exps[i] /= sum;
  }
  return exps;
}

function mapClassToDeviceType(deviceClass) {
  if (deviceClass === 'Laptop') return 'laptop';
  if (deviceClass === 'Mobile') return 'smartphone';
  return 'other_electronic';
}

function rawRgbToTensor(rgbBuffer) {
  const pixelCount = 224 * 224;
  const inputData = new Float32Array(3 * pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const base = i * 3;
    inputData[i] = (rgbBuffer[base] / 255 - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
    inputData[pixelCount + i] = (rgbBuffer[base + 1] / 255 - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
    inputData[2 * pixelCount + i] = (rgbBuffer[base + 2] / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
  }
  return new ort.Tensor('float32', inputData, [1, 3, 224, 224]);
}

let screenSession;
async function assessScreen(imageBuffer) {
  try {
    screenSession ??= ort.InferenceSession.create(path.join(TRAINED_APP_DIR, 'screen_damage.onnx'))
      .catch(error => {
        screenSession = undefined;
        throw error;
      });
    const session = await screenSession;
    const rgb = await sharp(imageBuffer).rotate().toColorspace('srgb')
      .resize(224, 224, { fit: 'fill' }).removeAlpha().raw().toBuffer();
    const result = await session.run({ input: rawRgbToTensor(rgb) });
    const margin = result.logits.data[0];
    if (margin >= 0.25) return 'Possible visible crack';
    if (margin <= -0.25) return 'No visible crack detected';
    return 'Inconclusive';
  } catch (error) {
    console.error('Screen assessment failed:', error.message);
    return 'Screen assessment unavailable';
  }
}

async function runSingleView(session, imageBuffer, resizeOptions) {
  const { data } = await sharp(imageBuffer)
    .rotate()
    .toColorspace('srgb')
    .resize(224, 224, resizeOptions)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const tensor = rawRgbToTensor(data);
  const outputs = await session.run({ input: tensor });
  return softmax(outputs.logits.data);
}

function evaluateProbabilities(probs, classNames) {
  const ranked = classNames
    .map((name, idx) => ({
      deviceClass: name,
      probability: Number(probs[idx]),
      confidencePct: Number((probs[idx] * 100).toFixed(1)),
    }))
    .sort((a, b) => b.probability - a.probability);

  const top1 = ranked[0];
  const top2 = ranked[1] || { probability: 0 };
  const margin = top1.probability - top2.probability;

  const isNotUnknown = top1.deviceClass.toLowerCase() !== 'unknown';
  const meetsStrict =
    isNotUnknown && top1.probability >= CONFIDENCE_THRESHOLD && margin >= MARGIN_THRESHOLD;
  const meetsDominant =
    isNotUnknown &&
    top1.probability >= DOMINANT_CONFIDENCE_THRESHOLD &&
    margin >= DOMINANT_MARGIN_THRESHOLD;

  return { ranked, top1, top2, margin, meetsStrict, meetsDominant };
}

/**
 * Analyzes an uploaded photo using ONLY the user's trained MobileNetV2 model.
 * Evaluates three geometric views (full-stretch matching app.py, center-crop to
 * avoid background clutter, and aspect-preserved contain) so tall portrait or wide
 * smartphone/laptop photos are reliably detected without stretching distortion.
 * If the model still cannot identify the object, returns `status: 'Unidentified'`.
 */
export async function analyzeDeviceImage(imageBuffer) {
  const session = await getTrainedSession();
  const classNames = getClassNames();

  const viewConfigs = [
    { name: 'full', options: { fit: 'fill' } },
    { name: 'center', options: { fit: 'cover', position: 'centre' } },
    {
      name: 'aspect_fit',
      options: { fit: 'contain', background: { r: 242, g: 244, b: 247, alpha: 1 } },
    },
  ];

  const viewProbs = await Promise.all(
    viewConfigs.map((v) => runSingleView(session, imageBuffer, v.options))
  );

  // Compute averaged probabilities across views as a balanced ensemble
  const avgProbs = new Float64Array(classNames.length);
  for (let i = 0; i < classNames.length; i++) {
    let sum = 0;
    for (let v = 0; v < viewProbs.length; v++) {
      sum += viewProbs[v][i];
    }
    avgProbs[i] = sum / viewProbs.length;
  }

  const viewEvaluations = viewProbs.map((probs, idx) => ({
    view: viewConfigs[idx].name,
    ...evaluateProbabilities(probs, classNames),
  }));
  const avgEval = evaluateProbabilities(avgProbs, classNames);

  // Pick the strongest identified evaluation:
  // 1) Any view (or ensemble) meeting strict threshold (highest confidence)
  // 2) Else ensemble or center/aspect view meeting dominant-winner threshold
  const strictMatches = [avgEval, ...viewEvaluations]
    .filter((ev) => ev.meetsStrict)
    .sort((a, b) => b.top1.probability - a.top1.probability);

  const dominantMatches = [avgEval, ...viewEvaluations]
    .filter((ev) => ev.meetsDominant)
    .sort((a, b) => b.top1.probability - a.top1.probability);

  // For borderline phone photos, verify the leading class without studio margins.
  let screenPhoto = imageBuffer;
  if (!strictMatches.length && !dominantMatches.length &&
      avgEval.top1.deviceClass === 'Mobile' &&
      avgEval.top1.probability >= DOMINANT_CONFIDENCE_THRESHOLD) {
    const { data, info } = await sharp(imageBuffer).rotate().trim({ threshold: 24 })
      .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
      .png().toBuffer({ resolveWithObject: true });
    if (info.width >= 32 && info.height >= 32) {
      const probs = await runSingleView(session, data, { fit: 'fill' });
      const cropped = evaluateProbabilities(probs, classNames);
      if (cropped.meetsStrict && cropped.top1.deviceClass === 'Mobile') {
        strictMatches.push(cropped);
        screenPhoto = data;
      }
    }
  }
  const chosen = strictMatches[0] || dominantMatches[0] || avgEval;
  const identified = Boolean(strictMatches[0] || dominantMatches[0]);

  const { ranked, top1, margin } = chosen;

  const topPredictions = ranked
    .slice(0, 3)
    .filter((item) => item.deviceClass.toLowerCase() !== 'unknown');

  const laptopProb = ranked.find((r) => r.deviceClass === 'Laptop')?.probability || 0;
  const mobileProb = ranked.find((r) => r.deviceClass === 'Mobile')?.probability || 0;
  const unknownProb = ranked.find((r) => r.deviceClass === 'Unknown')?.probability || 0;

  if (!identified) {
    return {
      identified: false,
      status: 'Unidentified',
      error: 'Unidentified device. Please upload a valid electronic device.',
      modelId: 'MobileNetV2 (fine-tuned device classifier)',
      deviceClass: 'Unidentified',
      deviceType: 'unknown',
      rawTopClass: top1.deviceClass,
      confidence: Number(top1.probability.toFixed(4)),
      confidencePct: top1.confidencePct,
      marginPct: Number((margin * 100).toFixed(1)),
      thresholds: {
        confidencePct: DOMINANT_CONFIDENCE_THRESHOLD * 100,
        marginPct: DOMINANT_MARGIN_THRESHOLD * 100,
      },
      topPredictions,
      deviceScores: {
        laptop: Number(laptopProb.toFixed(4)),
        smartphone: Number(mobileProb.toFixed(4)),
        other: Number(Math.max(unknownProb, 1 - laptopProb - mobileProb).toFixed(4)),
      },
      analyzedAt: new Date().toISOString(),
    };
  }

  const deviceType = mapClassToDeviceType(top1.deviceClass);

  return {
    identified: true,
    status: 'Identified',
    modelId: 'MobileNetV2 (fine-tuned device classifier)',
    deviceClass: top1.deviceClass,
    deviceType,
    ...(deviceType === 'smartphone' ? { screenDamage: await assessScreen(screenPhoto) } : {}),
    confidence: Number(top1.probability.toFixed(4)),
    confidencePct: top1.confidencePct,
    marginPct: Number((margin * 100).toFixed(1)),
    thresholds: {
      confidencePct: strictMatches[0] ? CONFIDENCE_THRESHOLD * 100 : DOMINANT_CONFIDENCE_THRESHOLD * 100,
      marginPct: strictMatches[0] ? MARGIN_THRESHOLD * 100 : DOMINANT_MARGIN_THRESHOLD * 100,
    },
    topPredictions,
    deviceScores: {
      laptop: Number(laptopProb.toFixed(4)),
      smartphone: Number(mobileProb.toFixed(4)),
      other: Number(Math.max(unknownProb, 1 - laptopProb - mobileProb).toFixed(4)),
    },
    analyzedAt: new Date().toISOString(),
  };
}
