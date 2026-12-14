"""Shared scoring helpers: accuracy and macro-F1 per split from a probability matrix."""
import numpy as np
from sklearn.metrics import accuracy_score, f1_score


def scores(probs, y, split):
    out = {}
    for s in ("train", "val", "test"):
        m = split == s
        pr = probs[m].argmax(1)
        out[s] = (accuracy_score(y[m], pr), f1_score(y[m], pr, average="macro"))
    return out


def fmt(name, sc):
    return (f"{name:42s} train {sc['train'][0]:.1%}  val {sc['val'][0]:.1%} / F1 {sc['val'][1]:.3f}"
            f"  test {sc['test'][0]:.1%} / F1 {sc['test'][1]:.3f}")
