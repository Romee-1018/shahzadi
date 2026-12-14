"""Patient-level stratified split of SkinDisNet into train / val / test (70/15/15).

All photos of one patient go to the same split, so the test score is honest.
Writes splits.csv and copies the images into dataset_used/<split>/<class>/.
"""
import argparse, shutil, zipfile
from pathlib import Path
import pandas as pd
from sklearn.model_selection import train_test_split

ap = argparse.ArgumentParser()
ap.add_argument("--dataset", default=r"..\SkinDisNet_2\SkinDisNet_2")
ap.add_argument("--out", default=".")
ap.add_argument("--seed", type=int, default=42)
a = ap.parse_args()
ds, out = Path(a.dataset), Path(a.out)

raw = out / "raw_images"
if not raw.exists():
    print("Extracting Preprocessed.zip ...")
    zipfile.ZipFile(ds / "Preprocessed.zip").extractall(raw)

df = pd.read_csv(ds / "SkinDisNet_Metadata.csv")
for c in df.select_dtypes(include=["object", "string"]):
    df[c] = df[c].str.strip()
df["path"] = [str(raw / "Preprocessed" / f / f"{i}.jpg") for f, i in zip(df.Folder_name, df.Image_id)]
assert all(Path(p).exists() for p in df.path), "some images are missing"

pat = df.groupby("Patient_id").Diagnosis.first().reset_index()
tr, tmp = train_test_split(pat, test_size=0.30, stratify=pat.Diagnosis, random_state=a.seed)
va, te = train_test_split(tmp, test_size=0.50, stratify=tmp.Diagnosis, random_state=a.seed)
split = {**{p: "train" for p in tr.Patient_id}, **{p: "val" for p in va.Patient_id}, **{p: "test" for p in te.Patient_id}}
df["split"] = df.Patient_id.map(split)

dst = out / "dataset_used"
for r in df.itertuples():
    d = dst / r.split / r.Diagnosis
    d.mkdir(parents=True, exist_ok=True)
    shutil.copy2(r.path, d / Path(r.path).name)
df["path"] = [f"dataset_used/{s}/{d}/{i}.jpg" for s, d, i in zip(df.split, df.Diagnosis, df.Image_id)]
df.to_csv(out / "splits.csv", index=False)
print(pd.crosstab(df.Diagnosis, df.split, margins=True))
print("patients:", df.groupby("split").Patient_id.nunique().to_dict())
