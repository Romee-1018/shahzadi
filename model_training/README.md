# SkinDisNet model training

1. `python make_split.py` : patient-level 70/15/15 split -> splits.csv + dataset_used/
2. `python train.py` : EfficientNet-B4 fine-tune -> output/ (weights, ONNX, metrics.json, report.md)
3. Integration (additions only, no existing file edited):
   - copy model.py -> myapp/myapp_backup/backend/app/services/model.py
   - copy output/skin_efficientnet_b4.onnx + output/labels.json -> myapp/myapp_backup/backend/models/
   - `pip install -r requirements-model.txt` inside backend/.venv
