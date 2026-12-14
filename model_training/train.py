"""Fine-tune EfficientNet-B4 (ImageNet/Noisy-Student pretrained) on SkinDisNet.

Stage 1: train only the new classifier head (frozen backbone).
Stage 2: fine-tune the whole network with a cosine learning rate.
Class imbalance: weighted sampling + label smoothing. Best epoch chosen on validation macro-F1.
Outputs in --out: skin_efficientnet_b4.pt, skin_efficientnet_b4.onnx, labels.json,
metrics.json, report.md, confusion_matrix_test.csv, history.csv.
"""
import argparse, json, time
from pathlib import Path
import numpy as np, pandas as pd, torch, torch.nn as nn, timm
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import transforms as T

ap = argparse.ArgumentParser()
ap.add_argument("--splits", default="splits.csv")
ap.add_argument("--out", default="output")
ap.add_argument("--arch", default="tf_efficientnet_b4.ns_jft_in1k")
ap.add_argument("--img", type=int, default=380)
ap.add_argument("--bs", type=int, default=16)
ap.add_argument("--head_epochs", type=int, default=3)
ap.add_argument("--epochs", type=int, default=25)
ap.add_argument("--patience", type=int, default=7)
ap.add_argument("--lr", type=float, default=3e-4)
ap.add_argument("--workers", type=int, default=4)
ap.add_argument("--limit", type=int, default=0, help="debug: use only N images per split")
ap.add_argument("--no_pretrained", action="store_true")
a = ap.parse_args()
torch.manual_seed(42); np.random.seed(42)
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
dev = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
print("device:", dev)

df = pd.read_csv(a.splits)
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
base = Path(a.splits).resolve().parent
MEAN, STD = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
tf_train = T.Compose([T.RandomResizedCrop(a.img, scale=(0.6, 1.0)), T.RandomHorizontalFlip(), T.RandomVerticalFlip(),
                      T.RandomRotation(20), T.ColorJitter(0.2, 0.2, 0.15, 0.03), T.ToTensor(), T.Normalize(MEAN, STD)])
tf_eval = T.Compose([T.Resize((a.img, a.img)), T.ToTensor(), T.Normalize(MEAN, STD)])

class DS(Dataset):
    def __init__(s, d, tf): s.p, s.y, s.tf = list(d.path), [cidx[c] for c in d.Diagnosis], tf
    def __len__(s): return len(s.p)
    def __getitem__(s, i): return s.tf(Image.open(base / s.p[i]).convert("RGB")), s.y[i]

parts = {k: df[df.split == k] for k in ("train", "val", "test")}
if a.limit: parts = {k: v.sample(min(a.limit, len(v)), random_state=0) for k, v in parts.items()}
ytr = np.array([cidx[c] for c in parts["train"].Diagnosis])
w = 1.0 / np.bincount(ytr, minlength=len(classes))[ytr]
sampler = WeightedRandomSampler(torch.tensor(w, dtype=torch.double), len(ytr), replacement=True)
pin = dev == "cuda"
dl_tr = DataLoader(DS(parts["train"], tf_train), a.bs, sampler=sampler, num_workers=a.workers, pin_memory=pin, drop_last=True)
mk = lambda k: DataLoader(DS(parts[k], tf_eval), a.bs * 2, num_workers=a.workers, pin_memory=pin)
dl_tr_eval, dl_va, dl_te = mk("train"), mk("val"), mk("test")

model = timm.create_model(a.arch, pretrained=not a.no_pretrained, num_classes=len(classes), drop_rate=0.4).to(dev)
crit = nn.CrossEntropyLoss(label_smoothing=0.1)
use_amp = dev == "cuda"
scaler = torch.amp.GradScaler("cuda", enabled=use_amp)

@torch.no_grad()
def predict(dl):
    model.eval(); P, Y = [], []
    for x, y in dl:
        with torch.autocast("cuda", enabled=use_amp):
            lo = model(x.to(dev)) + model(torch.flip(x, [3]).to(dev))  # flip TTA
        P.append(lo.float().softmax(1).cpu()); Y.append(y)
    return torch.cat(P).numpy(), torch.cat(Y).numpy()

def run_epoch(opt, sched=None):
    model.train(); tot = n = cor = 0
    for x, y in dl_tr:
        x, y = x.to(dev), y.to(dev); opt.zero_grad()
        with torch.autocast("cuda", enabled=use_amp):
            lo = model(x); loss = crit(lo, y)
        scaler.scale(loss).backward(); scaler.step(opt); scaler.update()
        if sched: sched.step()
        tot += loss.item() * len(y); n += len(y); cor += (lo.argmax(1) == y).sum().item()
    return tot / n, cor / n

hist, best, bad = [], -1, 0
def evaluate_and_maybe_save(ep, stage, loss, acc):
    global best, bad
    p, y = predict(dl_va); va_acc = accuracy_score(y, p.argmax(1)); va_f1 = f1_score(y, p.argmax(1), average="macro")
    hist.append(dict(epoch=ep, stage=stage, train_loss=round(loss, 4), train_acc_aug=round(acc, 4), val_acc=round(va_acc, 4), val_macro_f1=round(va_f1, 4)))
    print(hist[-1], flush=True)
    if va_f1 > best:
        best, bad = va_f1, 0; torch.save(model.state_dict(), out / "skin_efficientnet_b4.pt"); print("  saved best")
    else: bad += 1

# Stage 1: head only
for p_ in model.parameters(): p_.requires_grad = False
for p_ in model.get_classifier().parameters(): p_.requires_grad = True
opt = torch.optim.AdamW(model.get_classifier().parameters(), lr=1e-3, weight_decay=1e-4)
ep = 0
for _ in range(a.head_epochs):
    ep += 1; t = time.time(); l, acc = run_epoch(opt); print(f"epoch {ep} {time.time()-t:.0f}s"); evaluate_and_maybe_save(ep, "head", l, acc)

# Stage 2: full fine-tune
for p_ in model.parameters(): p_.requires_grad = True
opt = torch.optim.AdamW(model.parameters(), lr=a.lr, weight_decay=1e-2)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=a.lr, total_steps=a.epochs * len(dl_tr), pct_start=0.1)
bad = 0
for _ in range(a.epochs):
    ep += 1; t = time.time(); l, acc = run_epoch(opt, sched); print(f"epoch {ep} {time.time()-t:.0f}s"); evaluate_and_maybe_save(ep, "finetune", l, acc)
    if bad >= a.patience: print("early stop"); break
pd.DataFrame(hist).to_csv(out / "history.csv", index=False)

# Final evaluation with best weights
model.load_state_dict(torch.load(out / "skin_efficientnet_b4.pt", map_location=dev))
metrics, report = {"classes": classes, "arch": a.arch, "img_size": a.img, "device": dev, "best_val_macro_f1": best}, ["# SkinDisNet EfficientNet-B4 results\n"]
for name, dl in [("train", dl_tr_eval), ("val", dl_va), ("test", dl_te)]:
    p, y = predict(dl); pr = p.argmax(1)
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
json.dump({"classes": classes, "img_size": a.img, "mean": MEAN, "std": STD, "arch": a.arch}, open(out / "labels.json", "w"), indent=2)

# ONNX export for the backend (no PyTorch needed at serving time)
model.eval().to("cpu")
if hasattr(model, "set_exportable"): model.set_exportable(True)
torch.onnx.export(model, torch.randn(1, 3, a.img, a.img), out / "skin_efficientnet_b4.onnx", input_names=["image"], output_names=["logits"],
                  dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}}, opset_version=17, dynamo=False)
print("\n".join(report))
