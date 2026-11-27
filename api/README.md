---
title: Crop Yield API
sdk: docker
app_port: 7860
---
# Crop Yield API
FastAPI service for the Meeting 5 final model (Random Forest, no weather).
Retrain: `python train.py` (from this folder, needs `../Datasets/Data.csv`).
Endpoints: `GET /health`, `GET /meta`, `GET /history?district=&crop=`, `POST /predict`.
Note: `model.joblib` is 16 MB, so on a Hugging Face Space it must be tracked with git LFS.
