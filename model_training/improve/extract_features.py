"""Experiment 2: frozen pretrained backbones -> image embeddings (no training, inference only).

For every image in splits.csv: resize to the model's input size, average the pooled embedding over
identity + h-flip + v-flip. Saves feats_<name>.npy (N x D) in splits.csv order.
"""
import argparse, time
from pathlib import Path
import numpy as np, pandas as pd, torch, timm
from PIL import Image
from torchvision import transforms as T

ap = argparse.ArgumentParser()
ap.add_argument("--arch", required=True)
ap.add_argument("--name", required=True)
ap.add_argument("--img", type=int, default=0, help="override input size (0 = model default)")
ap.add_argument("--splits", default="../splits.csv")
a = ap.parse_args()
dev = "cuda" if torch.cuda.is_available() else "cpu"
df = pd.read_csv(a.splits); base = Path(a.splits).resolve().parent

kw = {"img_size": a.img} if a.img and "vit" in a.arch or (a.img and "eva" in a.arch) else {}
model = timm.create_model(a.arch, pretrained=True, num_classes=0, **kw).to(dev).eval()
cfg = timm.data.resolve_data_config({}, model=model)
size = a.img or cfg["input_size"][1]
tf = T.Compose([T.Resize((size, size), interpolation=T.InterpolationMode.BICUBIC), T.ToTensor(), T.Normalize(cfg["mean"], cfg["std"])])
print(a.arch, "input", size, "mean", cfg["mean"], flush=True)

F, t = [], time.time()
with torch.no_grad():
    for i, p in enumerate(df.path):
        x = tf(Image.open(base / p).convert("RGB")).unsqueeze(0)
        x = torch.cat([x, x.flip(3), x.flip(2)]).to(dev)
        with torch.autocast("cuda", enabled=dev == "cuda"):
            f = model(x).float().mean(0)
        F.append(f.cpu().numpy())
        if i % 300 == 0: print(i, f"{time.time() - t:.0f}s", flush=True)
np.save(f"feats_{a.name}.npy", np.array(F, dtype=np.float32))
print("saved", f"feats_{a.name}.npy", np.array(F).shape, f"{time.time() - t:.0f}s")
