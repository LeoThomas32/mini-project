"""Fit a MobileNetV2 classification head and compare it with the shipped head."""
import hashlib
import io
import json
import random
import zipfile
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from PIL import Image, ImageOps
from onnx import TensorProto, helper, numpy_helper

root = Path(__file__).resolve().parents[1]
app = root / "lifecycle_app/lifecycle_app"
out = root / "training-output"
out.mkdir(exist_ok=True)
classes = json.loads((app / "class_names.json").read_text())
model = onnx.load(app / "device_classifier.onnx")
last = model.graph.node[-1]
params = {p.name: p for p in model.graph.initializer}
weight = numpy_helper.to_array(params[last.input[1]]).copy()
bias = numpy_helper.to_array(params[last.input[2]]).copy()
model.graph.output.append(helper.make_tensor_value_info(last.input[0], TensorProto.FLOAT, [None, weight.shape[1]]))
options = ort.SessionOptions()
options.intra_op_num_threads = 4
session = ort.InferenceSession(model.SerializeToString(), options, providers=["CPUExecutionProvider"])
del model.graph.output[-1]
rng = random.Random(410)
seen = set()
archive = zipfile.ZipFile(root / "e-waste-18.zip")
mean = np.array([.485, .456, .406], np.float32)
std = np.array([.229, .224, .225], np.float32)


def features(split, limit=None):
    vectors, labels, images = [], [], []

    def flush():
        batch = np.stack(images).transpose(0, 3, 1, 2)
        vectors.extend(session.run([last.input[0]], {"input": batch})[0])
        images.clear()

    for label, name in enumerate(classes):
        entries = [p for p in archive.namelist() if p.startswith(f"data/{split}/{name}/")]
        rng.shuffle(entries)
        count = 0
        for path in entries:
            data = archive.read(path)
            digest = hashlib.sha256(data).digest()
            if digest in seen:
                continue
            try:
                with Image.open(io.BytesIO(data)) as photo:
                    rgb = ImageOps.exif_transpose(photo).convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
            except OSError:
                continue
            seen.add(digest)
            images.append((np.asarray(rgb, dtype=np.float32) / 255 - mean) / std)
            labels.append(label)
            count += 1
            if len(images) == 16:
                flush()
            if count == limit:
                break
    if images:
        flush()
    print(split, len(labels), flush=True)
    return np.stack(vectors), np.array(labels)


def scores(x, y, w, b):
    predicted = (x @ w.T + b).argmax(1)
    return {classes[int(k)]: float(np.mean(predicted[y == k] == k)) for k in np.unique(y)}


# Freeze the feature extractor and fine-tune its final layer with cross entropy.
x, y = features("train", 200)
v, vy = features("val")
w, b = weight.copy(), bias.copy()
best = -1
generator = np.random.default_rng(410)
for epoch in range(15):
    for indices in np.array_split(generator.permutation(len(y)), 50):
        batch = x[indices]
        logits = batch @ w.T + b
        probs = np.exp(logits - logits.max(1, keepdims=True))
        probs /= probs.sum(1, keepdims=True)
        probs[np.arange(len(indices)), y[indices]] -= 1
        grad = probs.T @ batch / len(indices)
        grad[classes.index("Unknown")] = 0
        w -= .03 * grad
        change = probs.mean(0)
        change[classes.index("Unknown")] = 0
        b -= .03 * change
    metric = np.mean(list(scores(v, vy, w, b).values()))
    if metric > best:
        best = metric
        chosen_w, chosen_b = w.copy(), b.copy()
for key, value in zip(last.input[1:], [chosen_w, chosen_b]):
    params[key].CopyFrom(numpy_helper.from_array(value, key))
onnx.save(model, out / "candidate.onnx")
t, ty = features("test")
report = {}
for name, weights, biases in [("current", weight, bias), ("candidate", chosen_w, chosen_b)]:
    by_class = scores(t, ty, weights, biases)
    report[name] = {"macro_recall": float(np.mean(list(by_class.values()))), "by_class": by_class,
                    "correct": int(((t @ weights.T + biases).argmax(1) == ty).sum())}
report["counts"] = dict(train=len(y), validation=len(vy), test=len(ty))
(out / "comparison.json").write_text(json.dumps(report, indent=2))
print(report, flush=True)
