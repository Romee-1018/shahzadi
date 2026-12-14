"""Experiment 3a: metadata-only classifier (lesion location multi-hot, age, sex).

Location strings are cleaned and split on '&', ',', '/', 'and', and parentheses ("Leg (Shin) & Foot" -> leg, shin, foot).
Model: class-balanced logistic regression, C tuned on validation macro-F1. Saves probs_meta.npz.
"""
import re
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from evaluate import scores, fmt

df = pd.read_csv("../splits.csv")
classes = sorted(df.Diagnosis.unique()); cidx = {c: i for i, c in enumerate(classes)}
y = np.array([cidx[c] for c in df.Diagnosis]); split = df.split.values

def parts(s):
    return [p.strip().lower() for p in re.split(r"&|,|/|\band\b|\(|\)", str(s)) if p.strip()]
locs = df.Leision_location.map(parts)
vocab = sorted({p for ps in locs[split == "train"] for p in ps})
X_loc = np.array([[1.0 if v in ps else 0.0 for v in vocab] for ps in locs])
age = df.Age.values.astype(float)
X = np.column_stack([X_loc, (df.Sex == "Male").astype(float), age / 80.0,
                     age < 2, (age >= 2) & (age < 12), (age >= 12) & (age < 18), (age >= 18) & (age < 40), age >= 40])

tr, va = split == "train", split == "val"
best = None
for C in [0.01, 0.03, 0.1, 0.3, 1, 3, 10]:
    clf = LogisticRegression(C=C, class_weight="balanced", max_iter=5000).fit(X[tr], y[tr])
    f1 = f1_score(y[va], clf.predict(X[va]), average="macro")
    if best is None or f1 > best[0]: best = (f1, C, clf)
print(f"location vocab {len(vocab)} terms; best C={best[1]} (val F1 {best[0]:.3f})")
probs = best[2].predict_proba(X)
np.savez("probs_meta.npz", probs=probs, y=y, split=split)
print(fmt("metadata only (location+age+sex)", scores(probs, y, split)))
