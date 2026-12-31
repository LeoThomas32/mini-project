"""Train a binary screen classifier on the supplied Figshare and Kaggle ZIPs."""
from pathlib import Path
import io
import json
import random
import zipfile

import numpy as np
import onnx
import onnxruntime as ort
from onnx import helper, TensorProto, numpy_helper
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
data = root / "training-output"
assets = root / "lifecycle_app/lifecycle_app"
model = onnx.load(assets / "device_classifier.onnx")
head = model.graph.node[-1]
feature = head.input[0]
model.graph.output.append(helper.make_tensor_value_info(feature, TensorProto.FLOAT, [None, 1280]))
options = ort.SessionOptions()
options.intra_op_num_threads = 3
session = ort.InferenceSession(model.SerializeToString(), options, providers=["CPUExecutionProvider"])
del model.graph.output[-1]

rows = []
rng = random.Random(2026)
for source, filename in [('figshare', 'figscreens.zip'), ('kaggle', 'screens.zip')]:
    with zipfile.ZipFile(data / filename) as archive:
        names = sorted(archive.namelist())
        rng.shuffle(names)
        counts = [0, 0]
        for name in names:
            parts = name.split('/')
            if parts[0] == '__MACOSX' or not name.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                continue
            if source == 'figshare':
                label = ['not_cracked', 'cracked'].index(parts[-2])
                split = parts[-3]
            else:
                label = ['Image_phones', 'Image_brokenphones'].index(parts[0])
                split = 'test' if counts[label] < 7 else 'valid' if counts[label] < 12 else 'train'
                counts[label] += 1
            with Image.open(io.BytesIO(archive.read(name))) as im:
                rgb = ImageOps.exif_transpose(im).convert('RGB')
                thumb = np.asarray(rgb.convert('L').resize((9, 8)))
                fingerprint = int.from_bytes(np.packbits(thumb[:, 1:] > thumb[:, :-1]).tobytes(), 'big')
                pixels = np.asarray(rgb.resize((224, 224), Image.Resampling.LANCZOS), dtype=np.float32)
            pixels = (pixels / 255 - np.float32([.485, .456, .406])) / np.float32([.229, .224, .225])
            vector = session.run([feature], {'input': pixels.transpose(2, 0, 1)[None]})[0][0]
            rows.append((split, source, label, fingerprint, vector))

# Reserve training examples first, excluding near-duplicates from subsequent splits.
seen = []
splits = {}
for split in ('train', 'valid', 'test'):
    kept = []
    for partition, source, label, fingerprint, vector in rows:
        if partition != split or any((fingerprint ^ previous).bit_count() <= 4 for previous in seen):
            continue
        seen.append(fingerprint)
        kept.append((source, label, vector))
    splits[split] = (np.stack([r[2] for r in kept]), np.array([r[1] for r in kept]), np.array([r[0] for r in kept]))

x, y, _ = splits['train']
avg = x.mean(0)
centered = x - avg
vx, vy, _ = splits['valid']
best = -1
for penalty in (1, 10, 100, 1000):
    targets = y.astype(np.float32) * 2 - 1
    w = centered.T @ np.linalg.solve(centered @ centered.T + penalty * np.eye(len(y)), targets - targets.mean())
    b = targets.mean() - avg @ w
    metric = np.mean([np.mean(((vx @ w + b > 0) == vy)[vy == k]) for k in (0, 1)])
    if metric > best:
        best, weight, bias = metric, w, b
# Positive margin indicates cracks. Keep borderline results inconclusive in the UI.
params = {p.name: p for p in model.graph.initializer}
for key, value in zip(head.input[1:], [weight[None], np.array([bias])]):
    params[key].CopyFrom(numpy_helper.from_array(value.astype(np.float32), key))
model.graph.output[0].type.tensor_type.shape.dim[1].dim_value = 1
onnx.checker.check_model(model)
onnx.save(model, assets / 'screen_damage.onnx')
for split, (x, y, sources) in splits.items():
    margin = x @ weight + bias
    for source in np.unique(sources):
        use = sources == source
        print(split, source, 'correct', sum((margin[use] > 0) == y[use]), '/', sum(use),
              'inconclusive', sum(abs(margin[use]) < .25))
