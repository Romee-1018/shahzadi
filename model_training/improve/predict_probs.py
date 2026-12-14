"""Save softmax probabilities of a trained checkpoint for every image (train/val/test), with test-time augmentation.

TTA = identity, h-flip, v-flip, hv-flip (and optionally 5 crops at 90%). Output: probs_<name>.npz with
probs (N x C), y, split, image ids in the order of splits.csv.
"""
import argparse
from pathlib import Path
import numpy as np, pandas as pd, torch, timm
from PIL import Image
from torchvision import transforms as T

ap = argparse.ArgumentParser()
ap.add_argument("--ckpt", required=True)
ap.add_argument("--arch", required=True)
ap.add_argument("--img", type=int, required=True)
ap.add_argument("--name", required=True)
ap.add_argument("--crops", action="store_true", help="also average 5 crops at 90%")
ap.add_argument("--splits", default="../splits.csv")
a = ap.parse_args()
dev = "cuda" if torch.cuda.is_available() else "cpu"
df = pd.read_csv(a.splits); base = Path(a.splits).resolve().parent
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
MEAN, STD = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
norm = T.Compose([T.ToTensor(), T.Normalize(MEAN, STD)])

model = timm.create_model(a.arch, pretrained=False, num_classes=len(classes))
model.load_state_dict(torch.load(a.ckpt, map_location="cpu")); model.to(dev).eval()

def views(img):
    v = [img.resize((a.img, a.img), Image.BILINEAR)]
    if a.crops:
        big = img.resize((int(a.img / 0.9), int(a.img / 0.9)), Image.BILINEAR)
        v += list(T.FiveCrop(a.img)(big))
    x = torch.stack([norm(i) for i in v])
    return torch.cat([x, x.flip(3), x.flip(2), x.flip(2).flip(3)])

P = []
with torch.no_grad():
    for i, p in enumerate(df.path):
        x = views(Image.open(base / p).convert("RGB")).to(dev)
        with torch.autocast("cuda", enabled=dev == "cuda"):
            pr = model(x).float().softmax(1).mean(0)
        P.append(pr.cpu().numpy())
        if i % 200 == 0: print(i, flush=True)
np.savez(f"probs_{a.name}.npz", probs=np.array(P), y=np.array([cidx[c] for c in df.Diagnosis]),
         split=df.split.values, image_id=df.Image_id.values, classes=np.array(classes))
print("saved", f"probs_{a.name}.npz")
