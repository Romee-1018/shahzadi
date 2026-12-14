"""Run 2: anti-overfitting fine-tune of EfficientNet-B2 (Noisy-Student) on SkinDisNet.

Changes vs train.py: smaller model (B2 @ 288px), more dropout + stochastic depth, stronger augmentation
(TrivialAugmentWide, RandomErasing), Mixup/CutMix with soft-target loss, early blocks kept frozen,
lower backbone LR with higher weight decay, and an EMA of the weights (validated, saved and exported).
Stage 1: head only. Stage 2: fine-tune everything except conv_stem, bn1 and blocks[0..1].
Best epoch chosen on validation macro-F1 (EMA weights).
Outputs in --out: skin_efficientnet_b2.pt, skin_efficientnet_b2.onnx, labels.json (with onnx_file),
metrics.json, report.md, confusion_matrix_test.csv, history.csv.
"""
import argparse, json, time
from pathlib import Path
import numpy as np, pandas as pd, torch, torch.nn as nn, timm
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix
from timm.data import Mixup
from timm.loss import SoftTargetCrossEntropy
from timm.utils import ModelEmaV3
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import transforms as T

ap = argparse.ArgumentParser()
ap.add_argument("--splits", default="splits.csv")
ap.add_argument("--out", default="output_v2")
ap.add_argument("--arch", default="tf_efficientnet_b2.ns_jft_in1k")
ap.add_argument("--name", default="skin_efficientnet_b2")
ap.add_argument("--img", type=int, default=288)
ap.add_argument("--bs", type=int, default=16)
ap.add_argument("--head_epochs", type=int, default=3)
ap.add_argument("--epochs", type=int, default=30)
ap.add_argument("--patience", type=int, default=8)
ap.add_argument("--lr_backbone", type=float, default=1e-4)
ap.add_argument("--lr_head", type=float, default=1e-3)
ap.add_argument("--wd", type=float, default=0.05)
ap.add_argument("--ema_decay", type=float, default=0.998)
ap.add_argument("--workers", type=int, default=0)
ap.add_argument("--limit", type=int, default=0, help="debug: use only N images per split")
a = ap.parse_args()
torch.manual_seed(42); np.random.seed(42)
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
dev = "cuda" if torch.cuda.is_available() else "cpu"
print("device:", dev, flush=True)

df = pd.read_csv(a.splits)
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
base = Path(a.splits).resolve().parent
MEAN, STD = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
tf_train = T.Compose([T.RandomResizedCrop(a.img, scale=(0.4, 1.0)), T.RandomHorizontalFlip(), T.RandomVerticalFlip(),
                      T.RandomRotation(30), T.TrivialAugmentWide(), T.ColorJitter(0.3, 0.3, 0.2, 0.05),
                      T.ToTensor(), T.Normalize(MEAN, STD), T.RandomErasing(p=0.25)])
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

model = timm.create_model(a.arch, pretrained=True, num_classes=len(classes), drop_rate=0.5, drop_path_rate=0.2).to(dev)
ema = ModelEmaV3(model, decay=a.ema_decay, use_warmup=True)
mixup = Mixup(mixup_alpha=0.4, cutmix_alpha=1.0, prob=0.8, label_smoothing=0.1, num_classes=len(classes))
crit = SoftTargetCrossEntropy()
use_amp = dev == "cuda"
scaler = torch.amp.GradScaler("cuda", enabled=use_amp)
step = 0

@torch.no_grad()
def predict(net, dl):
    net.eval(); P, Y = [], []
    for x, y in dl:
        with torch.autocast("cuda", enabled=use_amp):
            lo = net(x.to(dev)) + net(torch.flip(x, [3]).to(dev))  # flip TTA
        P.append(lo.float().softmax(1).cpu()); Y.append(y)
    return torch.cat(P).numpy(), torch.cat(Y).numpy()

def run_epoch(opt, sched=None):
    global step
    model.train(); tot = n = cor = 0
    for x, y in dl_tr:
        x, y = x.to(dev), y.to(dev); xm, ym = mixup(x, y); opt.zero_grad()
        with torch.autocast("cuda", enabled=use_amp):
            lo = model(xm); loss = crit(lo, ym)
        scaler.scale(loss).backward(); scaler.step(opt); scaler.update()
        if sched: sched.step()
        step += 1; ema.update(model, step=step)
        tot += loss.item() * len(y); n += len(y); cor += (lo.argmax(1) == y).sum().item()
    return tot / n, cor / n

hist, best, bad = [], -1, 0
ckpt = out / f"{a.name}.pt"
def evaluate_and_maybe_save(ep, stage, loss, acc, dt):
    global best, bad
    p, y = predict(ema.module, dl_va); va_acc = accuracy_score(y, p.argmax(1)); va_f1 = f1_score(y, p.argmax(1), average="macro")
    hist.append(dict(epoch=ep, stage=stage, seconds=round(dt), train_loss=round(loss, 4), train_acc_mixed=round(acc, 4),
                     val_acc=round(va_acc, 4), val_macro_f1=round(va_f1, 4)))
    print(hist[-1], flush=True)
    if va_f1 > best:
        best, bad = va_f1, 0; torch.save(ema.module.state_dict(), ckpt); print("  saved best (EMA)", flush=True)
    else: bad += 1

# Stage 1: head only
for p_ in model.parameters(): p_.requires_grad = False
for p_ in model.get_classifier().parameters(): p_.requires_grad = True
opt = torch.optim.AdamW(model.get_classifier().parameters(), lr=a.lr_head, weight_decay=1e-4)
ep = 0
for _ in range(a.head_epochs):
    ep += 1; t = time.time(); l, acc = run_epoch(opt); evaluate_and_maybe_save(ep, "head", l, acc, time.time() - t)

# Stage 2: fine-tune, keeping the stem and the first two block groups frozen
for p_ in model.parameters(): p_.requires_grad = True
for m in [model.conv_stem, model.bn1, model.blocks[0], model.blocks[1]]:
    for p_ in m.parameters(): p_.requires_grad = False
head_ids = {id(p_) for p_ in model.get_classifier().parameters()}
backbone = [p_ for p_ in model.parameters() if p_.requires_grad and id(p_) not in head_ids]
opt = torch.optim.AdamW([{"params": backbone, "lr": a.lr_backbone}, {"params": list(model.get_classifier().parameters()), "lr": a.lr_head}],
                        weight_decay=a.wd)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=[a.lr_backbone, a.lr_head], total_steps=a.epochs * len(dl_tr), pct_start=0.1)
bad = 0
for _ in range(a.epochs):
    ep += 1; t = time.time(); l, acc = run_epoch(opt, sched); evaluate_and_maybe_save(ep, "finetune", l, acc, time.time() - t)
    if bad >= a.patience: print("early stop", flush=True); break
pd.DataFrame(hist).to_csv(out / "history.csv", index=False)

# Final evaluation with the best EMA weights
model.load_state_dict(torch.load(ckpt, map_location=dev))
metrics, report = {"classes": classes, "arch": a.arch, "img_size": a.img, "device": dev, "best_val_macro_f1": best},     [f"# SkinDisNet {a.arch} (run 2, anti-overfitting) results\n"]
for name, dl in [("train", dl_tr_eval), ("val", dl_va), ("test", dl_te)]:
    p, y = predict(model, dl); pr = p.argmax(1)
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

model.eval().to("cpu")
if hasattr(model, "set_exportable"): model.set_exportable(True)
torch.onnx.export(model, torch.randn(1, 3, a.img, a.img), out / onnx_file, input_names=["image"], output_names=["logits"],
                  dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}}, opset_version=17, dynamo=False)
print("\n".join(report), flush=True)
