"""Evaluate a saved checkpoint without retraining (used for the stopped B4 run 1).

Rebuilds the model, loads the weights, computes clean train/val/test accuracy, macro-F1,
per-class report and test confusion matrix (flip TTA, same as train.py), and exports ONNX + labels.json.
"""
import argparse, json
from pathlib import Path
import numpy as np, pandas as pd, torch, timm
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms as T

ap = argparse.ArgumentParser()
ap.add_argument("--splits", default="splits.csv")
ap.add_argument("--out", default="output")
ap.add_argument("--ckpt", default="output/skin_efficientnet_b4.pt")
ap.add_argument("--arch", default="tf_efficientnet_b4.ns_jft_in1k")
ap.add_argument("--name", default="skin_efficientnet_b4")
ap.add_argument("--img", type=int, default=380)
ap.add_argument("--bs", type=int, default=16)
ap.add_argument("--title", default="SkinDisNet EfficientNet-B4 (run 1, stopped early; best checkpoint) results")
a = ap.parse_args()
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
dev = "cuda" if torch.cuda.is_available() else "cpu"

df = pd.read_csv(a.splits)
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
base = Path(a.splits).resolve().parent
MEAN, STD = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
tf_eval = T.Compose([T.Resize((a.img, a.img)), T.ToTensor(), T.Normalize(MEAN, STD)])

class DS(Dataset):
    def __init__(s, d): s.p, s.y = list(d.path), [cidx[c] for c in d.Diagnosis]
    def __len__(s): return len(s.p)
    def __getitem__(s, i): return tf_eval(Image.open(base / s.p[i]).convert("RGB")), s.y[i]

model = timm.create_model(a.arch, pretrained=False, num_classes=len(classes)).to(dev)
model.load_state_dict(torch.load(a.ckpt, map_location=dev)); model.eval()
use_amp = dev == "cuda"

@torch.no_grad()
def predict(dl):
    P, Y = [], []
    for x, y in dl:
        with torch.autocast("cuda", enabled=use_amp):
            lo = model(x.to(dev)) + model(torch.flip(x, [3]).to(dev))
        P.append(lo.float().softmax(1).cpu()); Y.append(y)
    return torch.cat(P).numpy(), torch.cat(Y).numpy()

metrics, report = {"classes": classes, "arch": a.arch, "img_size": a.img, "device": dev, "checkpoint": str(a.ckpt)}, [f"# {a.title}\n"]
for name in ("train", "val", "test"):
    p, y = predict(DataLoader(DS(df[df.split == name]), a.bs, num_workers=0)); pr = p.argmax(1)
    metrics[name] = {"images": int(len(y)), "accuracy": round(accuracy_score(y, pr), 4),
                     "macro_f1": round(f1_score(y, pr, average="macro"), 4),
                     "per_class": classification_report(y, pr, labels=range(len(classes)), target_names=classes, output_dict=True, zero_division=0)}
    report.append(f"## {name} ({len(y)} images): accuracy {accuracy_score(y, pr):.2%}, macro-F1 {metrics[name]['macro_f1']:.3f}\n```\n"
                  + classification_report(y, pr, labels=range(len(classes)), target_names=classes, digits=3, zero_division=0) + "```\n")
    if name == "test":
        cm = pd.DataFrame(confusion_matrix(y, pr, labels=range(len(classes))), index=classes, columns=classes)
        cm.to_csv(out / "confusion_matrix_test.csv"); report.append("Test confusion matrix (rows = true, columns = predicted):\n```\n" + cm.to_string() + "\n```\n")
json.dump(metrics, open(out / "metrics.json", "w"), indent=2)
(out / "report.md").write_text("\n".join(report), encoding="utf-8")
onnx_file = f"{a.name}.onnx"
json.dump({"classes": classes, "img_size": a.img, "mean": MEAN, "std": STD, "arch": a.arch, "onnx_file": onnx_file},
          open(out / "labels.json", "w"), indent=2)
model.to("cpu")
if hasattr(model, "set_exportable"): model.set_exportable(True)
torch.onnx.export(model, torch.randn(1, 3, a.img, a.img), out / onnx_file, input_names=["image"], output_names=["logits"],
                  dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}}, opset_version=17, dynamo=False)
print("\n".join(report))
