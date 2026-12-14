"""SkinDisNet EfficientNet-B4 classifier for the SkinAI Detect backend.

Loaded by app/services/analyzer.py, which calls predict_image(image_bytes, content_type).
Needs: onnxruntime, numpy, Pillow (see requirements-model.txt).
Model files live in backend/models/ (the .onnx named by labels.json "onnx_file", default skin_efficientnet_b4.onnx, + labels.json),
or in the folder set by the SKIN_MODEL_DIR environment variable.
"""
import io, json, os
from functools import lru_cache
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

MODEL_DIR = Path(os.getenv("SKIN_MODEL_DIR", Path(__file__).resolve().parents[2] / "models"))

# Screening risk per condition: Scabies is highly contagious and needs prompt treatment,
# Tinea (ringworm) is a contagious fungal infection; the dermatitis/eczema types are non-contagious.
RISK = {"Scabies": "High", "Tinea Corporis": "Medium", "Atopic Dermatitis": "Low",
        "Contact Dermatitis": "Low", "Eczema": "Low", "Seborrheic Dermatitis": "Low"}
LOW_CONFIDENCE = 50.0  # below this, risk is raised to at least Medium


@lru_cache(maxsize=1)
def _load():
    meta = json.loads((MODEL_DIR / "labels.json").read_text(encoding="utf-8"))
    onnx_file = meta.get("onnx_file", "skin_efficientnet_b4.onnx")
    sess = ort.InferenceSession(str(MODEL_DIR / onnx_file), providers=["CPUExecutionProvider"])
    return sess, meta


def _preprocess(image_bytes: bytes, meta: dict) -> np.ndarray:
    size = meta["img_size"]
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB").resize((size, size), Image.BILINEAR)
    x = (np.asarray(img, dtype=np.float32) / 255.0 - np.array(meta["mean"], np.float32)) / np.array(meta["std"], np.float32)
    x = x.transpose(2, 0, 1)[None]
    return np.concatenate([x, x[..., ::-1]]).astype(np.float32)  # original + horizontal flip


def predict_image(image_bytes: bytes, content_type: str) -> dict:
    sess, meta = _load()
    logits = sess.run(None, {"image": _preprocess(image_bytes, meta)})[0]
    e = np.exp(logits - logits.max(1, keepdims=True))
    probs = (e / e.sum(1, keepdims=True)).mean(0)
    i = int(probs.argmax())
    diagnosis, confidence = meta["classes"][i], round(float(probs[i]) * 100, 1)
    risk = RISK.get(diagnosis, "Medium")
    if confidence < LOW_CONFIDENCE and risk == "Low":
        risk = "Medium"
    return {"diagnosis": diagnosis, "risk": risk, "confidence": confidence}
