import { searchRepairGuides } from './ifixit.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import { evaluateRecommendations } from './recommendationEngine.js';
import {
  analyzeDeviceImage,
  getClassNames,
  getModelStatus,
  getTrainedSession,
} from './visionAnalyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image uploads (JPG, PNG, WebP) are supported.'));
    }
    cb(null, true);
  },
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    model: getModelStatus(),
    classes: getClassNames(),
  });
});

app.get('/api/repair-guides', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query || query.length > 141) {
    return res.status(400).json({ error: 'Enter a device model and an optional repair topic.' });
  }
  const key = process.env.IFIXIT_API_KEY;
  if (!key) {
    return res.status(503).json({ error: 'Guide lookup is unavailable here. Open the direct iFixit search below.' });
  }
  try {
    const guides = await searchRepairGuides(query, key);
    return res.json({ guides });
  } catch (error) {
    console.error('Repair guide lookup failed:', error.message);
    return res.status(502).json({ error: 'Could not load guides from iFixit. Try the direct search below.' });
  }
});

app.post('/api/warmup', async (_req, res) => {
  try {
    getTrainedSession().catch((err) => {
      console.error('Model warmup error:', err);
    });
    res.json({ ok: true, model: getModelStatus() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/analyze-image', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: 'Please upload an image file under field "photo".' });
    }
    const analysis = await analyzeDeviceImage(req.file.buffer);
    res.json({ ok: true, analysis });
  } catch (err) {
    console.error('Image analysis failed:', err);
    res.status(500).json({
      error: err?.message || 'Failed to analyze image.',
      model: getModelStatus(),
    });
  }
});

app.post('/api/recommend', (req, res) => {
  try {
    const { imageAnalysis, answers } = req.body || {};
    if (!imageAnalysis?.identified) {
      return res.status(400).json({
        error: 'Unidentified device. Please upload a photo that your trained model can identify first.',
      });
    }
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Missing follow-up answers payload.' });
    }
    const recommendation = evaluateRecommendations({ imageAnalysis, answers });
    res.json({ ok: true, recommendation });
  } catch (err) {
    console.error('Recommendation failed:', err);
    res.status(500).json({ error: err?.message || 'Failed to generate recommendation.' });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message || 'Bad request' });
  }
  res.status(500).json({ error: 'Internal server error' });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Device Triage Advisor API running on http://localhost:${PORT}`);
});
