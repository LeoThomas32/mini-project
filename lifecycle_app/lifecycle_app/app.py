import io
import json
from flask import Flask, jsonify, render_template, request
from PIL import Image
import torch
import torch.nn as nn
from torchvision import transforms
from torchvision.models import mobilenet_v2

app = Flask(__name__)

MODEL_PATH = "device_classifier.pth"
CLASSES_PATH = "class_names.json"

CONFIDENCE_THRESHOLD = 0.65
MARGIN_THRESHOLD = 0.20

with open(CLASSES_PATH, "r") as f:
    CLASS_NAMES = json.load(f)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Loading MobileNetV2 on {device}...", flush=True)

model = mobilenet_v2(weights=None)
model.classifier = nn.Sequential(
    nn.Dropout(p=0.35),
    nn.Linear(model.last_channel, len(CLASS_NAMES)),
)
model.load_state_dict(torch.load(MODEL_PATH, map_location=device, weights_only=True))
model = model.to(device)
model.eval()

preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/identify", methods=["POST"])
def identify():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded."}), 400

    file = request.files["image"]
    try:
        img = Image.open(io.BytesIO(file.read())).convert("RGB")
    except Exception:
        return jsonify({"error": "Invalid image file."}), 400

    tensor = preprocess(img).unsqueeze(0).to(device)
    with torch.no_grad():
        logits = model(tensor)
        probs = torch.softmax(logits, dim=1)[0].cpu().numpy()

    sorted_idx = probs.argsort()[::-1]
    top1_idx, top2_idx = sorted_idx[0], sorted_idx[1]
    top1_class = CLASS_NAMES[top1_idx]
    top1_conf = float(probs[top1_idx])
    margin = top1_conf - float(probs[top2_idx])

    if (
        top1_class.lower() == "unknown"
        or top1_conf < CONFIDENCE_THRESHOLD
        or margin < MARGIN_THRESHOLD
    ):
        return jsonify({
            "identified": False,
            "error": "Unidentified device. Please upload a valid electronic device.",
        }), 400

    top3 = [
        {"device_class": CLASS_NAMES[i], "confidence": round(float(probs[i]) * 100, 1)}
        for i in sorted_idx[:3]
        if CLASS_NAMES[i].lower() != "unknown"
    ]

    return jsonify({
        "identified": True,
        "device_class": top1_class,
        "confidence": round(top1_conf * 100, 1),
        "margin": round(margin * 100, 1),
        "top_predictions": top3,
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True, use_reloader=False)