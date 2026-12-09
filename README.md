# Device Triage Advisor

An offline full-stack web application that evaluates whether an electronic device should be **repaired, reused, resold, donated, or recycled**—using **only your trained MobileNetV2 model** (`lifecycle_app/lifecycle_app/device_classifier.pth` exported to ONNX) combined with owner follow-up questions and transparent explanations.

## Features

1. **Trained Device Classifier (`device_classifier.pth` → ONNX)**
   - Uses your trained MobileNetV2 model (`lifecycle_app/lifecycle_app/device_classifier.onnx` + `class_names.json`, 19 classes) via `onnxruntime-node`.
   - Applies the exact preprocessing (`224×224` RGB, ImageNet normalization) and thresholds (`65%` confidence, `20%` margin) from `lifecycle_app/lifecycle_app/app.py`.
   - If the top class is `Unknown` or below threshold, the app reports **Unidentified** and blocks continuing until a recognizable device photo is uploaded.

2. **Visible Condition & Follow-Up Questions**
   - After identification, captures visible physical damage observed on the device plus internal/functional details a photo cannot reveal:
     - Whether the device turns on and boots properly
     - How long the battery lasts
     - Problems noticed by the owner
     - Approximate device age and optional notes

3. **5-Option Recommendation Engine & Transparent Explanations**
   - Scores and explains all five options: **Repair**, **Reuse / Repurpose**, **Resell**, **Donate**, and **Recycle**.
   - Lists supporting and cautionary reasons tagged by source (`Image Analysis`, `Your Answers`, or `Combined Assessment`) alongside practical next steps, safety alerts, and an explicit estimate-only disclaimer.

## Getting Started

```bash
npm install
npm run dev              # starts Express API (3001) + Vite frontend (5173)
```

Or build and run as a single production server:

```bash
npm run build
npm start                # serves API + built frontend on http://localhost:3001
```

## Tests

```bash
npm test
```
