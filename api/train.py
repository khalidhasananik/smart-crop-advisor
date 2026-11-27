"""Retrain the Meeting 5 final model (RF, no weather) on ALL rows 2013-2021 and save it.

Run from the api/ folder:  python train.py
Writes: model.joblib, meta.json (districts, crops, last known yield per district-crop, history).
"""
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error

DATA_PATH = '../Datasets/Data.csv'
TARGET, AREA = 'Production (M.Ton)', 'Area (Hectares)'
KEYS = ['Zilla/Division', 'Item Type']

df = pd.read_csv(DATA_PATH)
df = df[(df[AREA] > 0) & (df[TARGET] > 0)].reset_index(drop=True)
df['Yield'] = df[TARGET] / df[AREA]
df = df.sort_values(KEYS + ['Year']).reset_index(drop=True)
grp = df.groupby(KEYS)
df['Lag Yield'] = grp['Yield'].shift(1)
df.loc[grp['Year'].shift(1) != df['Year'] - 1, 'Lag Yield'] = np.nan

FEATURES = ['Year', AREA, 'Lag Yield']
X = pd.get_dummies(df[FEATURES + KEYS], columns=KEYS, dtype=int)


def rf():
    return RandomForestRegressor(n_estimators=300, random_state=42, n_jobs=-1)


# Sanity check: same split as Meeting 5 must reproduce R2 0.927 / MAE 0.190
tr, te = df['Year'] <= 2019, df['Year'] >= 2020
chk = rf().fit(X[tr], df.loc[tr, 'Yield'])
p = chk.predict(X[te])
print(f"check 2020-21: R2={r2_score(df.loc[te, 'Yield'], p):.3f} MAE={mean_absolute_error(df.loc[te, 'Yield'], p):.3f}")

# Final model on everything
model = rf().fit(X, df['Yield'])
joblib.dump({'model': model, 'columns': list(X.columns)}, 'model.joblib', compress=3)

last = df.sort_values('Year').groupby(KEYS).tail(1)
meta = {
    'districts': sorted(df['Zilla/Division'].unique().tolist()),
    'crops': sorted(df['Item Type'].unique().tolist()),
    'last_known': {f"{r['Zilla/Division']}|{r['Item Type']}":
                   {'year': int(r['Year']), 'yield': round(float(r['Yield']), 4), 'area': float(r[AREA])}
                   for _, r in last.iterrows()},
    'history': {f"{k[0]}|{k[1]}": [{'year': int(y), 'yield': round(float(v), 4)}
                                   for y, v in zip(g['Year'], g['Yield'])]
                for k, g in df.groupby(KEYS)},
    'model_note': 'RF, year+area+last-year-yield+district+crop, trained 2013-2021. Meeting 5 check: R2 0.927, MAE 0.190 t/ha (2020-21).',
}
with open('meta.json', 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False)
print('saved; rows', len(df), 'combos', len(meta['last_known']))
