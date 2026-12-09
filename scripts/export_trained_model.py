import json
from pathlib import Path
import numpy as np
import onnx
import onnxruntime as ort
import torch
import torch.nn as nn
from torchvision.models import mobilenet_v2

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "lifecycle_app" / "lifecycle_app"
MODEL_PTH = APP_DIR / "device_classifier.pth"
CLASSES_JSON = APP_DIR / "class_names.json"
MODEL_ONNX = APP_DIR / "device_classifier.onnx"

class_names = json.loads(CLASSES_JSON.read_text(encoding="utf-8"))

model = mobilenet_v2(weights=None)
model.classifier = nn.Sequential(
    nn.Dropout(p=0.35),
    nn.Linear(model.last_channel, len(class_names)),
)
state_dict = torch.load(MODEL_PTH, map_location="cpu", weights_only=True)
model.load_state_dict(state_dict)
model.eval()

dummy = torch.randn(1, 3, 224, 224)

torch.onnx.export(
    model,
    dummy,
    str(MODEL_ONNX),
    export_params=True,
    opset_version=18,
    do_constant_folding=True,
    input_names=["input"],
    output_names=["logits"],
    dynamic_axes={"input": {0: "batch"}, "logits": {0: "batch"}},
    dynamo=False,
)

# Inline external data if torch created a .data sidecar, so ONNX is a single self-contained file
onnx_model = onnx.load(str(MODEL_ONNX), load_external_data=True)
onnx.save_model(onnx_model, str(MODEL_ONNX), save_as_external_data=False)
data_sidecar = Path(str(MODEL_ONNX) + ".data")
if data_sidecar.exists():
    data_sidecar.unlink()

# Verify numerical equivalence between PyTorch and ONNX Runtime
with torch.no_grad():
    pt_logits = model(dummy).numpy()

sess = ort.InferenceSession(str(MODEL_ONNX), providers=["CPUExecutionProvider"])
ort_logits = sess.run(["logits"], {"input": dummy.numpy()})[0]
max_diff = float(np.max(np.abs(pt_logits - ort_logits)))

print(f"Exported {MODEL_ONNX} ({MODEL_ONNX.stat().st_size} bytes)")
print(f"Classes ({len(class_names)}): {class_names}")
print(f"Max PyTorch vs ONNX logit diff: {max_diff:.6e}")
assert max_diff < 1e-3, f"ONNX diff too large: {max_diff}"
