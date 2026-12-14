"""Experiment 2b: class-balanced logistic regression on frozen embeddings (C tuned on validation macro-F1).

Usage: python linear_probe.py dinov2 convnext ...   (one model per name, plus all-concatenated if >1)
Saves probs_lin_<name>.npz for later ensembling / fusion.
"""
import sys
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.preprocessing import StandardScaler
from evaluate import scores, fmt

df = pd.read_csv("../splits.csv")
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
y = np.array([cidx[c] for c in df.Diagnosis]); split = df.split.values
tr, va = split == "train", split == "val"

def probe(X, name):
    X = StandardScaler().fit(X[tr]).transform(X)
    best = None
    for C in [0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3]:
        clf = LogisticRegression(C=C, class_weight="balanced", max_iter=3000).fit(X[tr], y[tr])
        f1 = f1_score(y[va], clf.predict(X[va]), average="macro")
        if best is None or f1 > best[0]: best = (f1, C, clf)
    probs = best[2].predict_proba(X)
    np.savez(f"probs_lin_{name}.npz", probs=probs, y=y, split=split)
    print(fmt(f"linear[{name}] C={best[1]}", scores(probs, y, split)), flush=True)

names = sys.argv[1:]
feats = {n: np.load(f"feats_{n}.npy") for n in names}
for n in names: probe(feats[n], n)
if len(names) > 1: probe(np.concatenate([feats[n] for n in names], 1), "concat_" + "+".join(names))
