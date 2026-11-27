"""Crop yield API (Meeting 5 final model). Run: uvicorn app:app --port 8000"""
import json
import os
import joblib
import numpy as np
import pandas as pd
import shap
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

HERE = os.path.dirname(os.path.abspath(__file__))
bundle = joblib.load(os.path.join(HERE, 'model.joblib'))
MODEL, COLUMNS = bundle['model'], bundle['columns']
META = json.load(open(os.path.join(HERE, 'meta.json'), encoding='utf-8'))
EXPLAINER = shap.TreeExplainer(MODEL)
AREA = 'Area (Hectares)'
LAST_YEAR_IN_DATA = 2021

app = FastAPI(title='Crop Yield API', version='1.0')
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['*'], allow_headers=['*'])


class PredictIn(BaseModel):
    district: str
    crop: str
    area_ha: float = Field(gt=0, description='Planted area in hectares')
    year: int = Field(default=LAST_YEAR_IN_DATA + 1, ge=2013, le=2035)
    last_year_yield: float | None = Field(default=None, gt=0, description='t/ha last year; defaults to latest known')


def build_row(p: PredictIn):
    key = f'{p.district}|{p.crop}'
    if key not in META['last_known']:
        raise HTTPException(404, f'No data for {p.district} / {p.crop}')
    lag = p.last_year_yield if p.last_year_yield is not None else META['last_known'][key]['yield']
    row = pd.DataFrame(0, index=[0], columns=COLUMNS)
    row['Year'], row[AREA], row['Lag Yield'] = p.year, p.area_ha, lag
    for col in (f'Zilla/Division_{p.district}', f'Item Type_{p.crop}'):
        if col in row.columns:
            row[col] = 1
    return row, lag, key


@app.get('/health')
def health():
    return {'ok': True}


@app.get('/meta')
def meta():
    return {'districts': META['districts'], 'crops': META['crops'], 'model_note': META['model_note'],
            'last_known': META['last_known']}


@app.get('/history')
def history(district: str, crop: str):
    h = META['history'].get(f'{district}|{crop}')
    if h is None:
        raise HTTPException(404, 'No history for that district/crop')
    return {'district': district, 'crop': crop, 'history': h}


@app.post('/predict')
def predict(p: PredictIn):
    row, lag, key = build_row(p)
    y = float(MODEL.predict(row)[0])
    sv = EXPLAINER.shap_values(row)[0]
    base = float(np.ravel(EXPLAINER.expected_value)[0])
    # Merge one-hot columns so district / crop each show as one contribution
    contrib = {'Last year yield': 0.0, 'Year': 0.0, 'Area': 0.0, 'Crop': 0.0, 'District': 0.0}
    for col, v in zip(COLUMNS, sv):
        name = ('Last year yield' if col == 'Lag Yield' else 'Year' if col == 'Year' else 'Area' if col == AREA
                else 'Crop' if col.startswith('Item Type_') else 'District')
        contrib[name] += float(v)
    return {
        'yield_t_per_ha': round(y, 3),
        'production_tonnes': round(y * p.area_ha, 1),
        'last_year_yield_used': round(lag, 3),
        'typical_error_t_per_ha': 0.19,
        'explanation': {'base_value': round(base, 3),
                        'contributions': sorted(({'feature': k, 'effect_t_per_ha': round(v, 3)} for k, v in contrib.items()),
                                                key=lambda d: -abs(d['effect_t_per_ha']))},
    }
