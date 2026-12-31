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

## Lifecycle reports

The React app starts on a dashboard. Choose a device or identify it with an optional photo, then select or describe the main issue. Each of the 18 trained device categories has its own issue choices. Approximate age and repair economics are optional. The ONNX model supplies device identification. Visible damage and functional symptoms come from the user, including supported phrases in the optional description.

The server uses transparent rules for condition, repairability, life extension, sustainability and lifecycle suitability. Optional INR inputs let you supply a repair quote or resale estimates. The report shows unavailable values when those inputs are blank. Sustainability uses a weighted mean of available factors. It is an internal indicator and does not measure carbon savings.

Assessment history is stored in the current browser. Saved reports retain scores and recommendations. Print the report and choose Save as PDF in the print dialog to include the current assessment photo.

## iFixit guide search

Set IFIXIT_API_KEY in the server environment to enable guide search. On Render, add it under the web service Environment settings. Users enter an exact model and optional repair topic on a Repair report. Guide links open iFixit, where the original instructions, authors, and parts and tools are listed. A direct iFixit search is available while API search is unavailable.
