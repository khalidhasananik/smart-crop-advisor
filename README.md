# Smart Crop Advisor

A dashboard for one field in Bangladesh that joins three things:

- **Field**: live readings from a 7-in-1 soil probe (ESP32 → ThingSpeak), with a replay of a recorded session.
- **Forecast**: next-season yield (t/ha) for a district and crop from a Random Forest model, shown next to the
  no-ML baseline ("same as last season") and its typical error, with a SHAP explanation.
- **Advisor**: fertilizer amounts from the BARC *Fertilizer Recommendation Guide 2024*, converted to products
  (urea, TSP, MoP, gypsum, zinc sulphate) for the field, with application timing. Labelled preliminary.

## Layout

```
web/        Next.js app (Vercel). Field / Forecast / Advisor.
api/        FastAPI model service (Docker, deployed on Render via render.yaml): /health, /meta, /history, /predict
research/   fertilizer.md: the BARC tables and probe caveats behind the Advisor
meetings/   the ML notebooks, one per step (Meeting02 baseline ... Meeting05 final model) + explainers
Datasets/   Data.csv (yearly) and Data_Monthly.csv (monthly weather), used by the notebooks and api/train.py
hardware/   esp32_soil: ESP32 + MAX485 + 7-in-1 probe -> ThingSpeak; probe_debug: wiring/probe test
PRODUCT.md  product brief
```

## Hardware

| MAX485 module | ESP32 | | Soil probe wire | Goes to |
|---|---|---|---|---|
| RO | G17 | | Brown (+) | 5V |
| DI | G16 | | Black (-) | GND |
| RE + DE | G4 | | Yellow | MAX485 A |
| VCC / GND | 3V3 / GND | | Blue | MAX485 B |

Copy `hardware/esp32_soil/secrets.example.h` to `secrets.h`, fill in Wi-Fi and ThingSpeak values, and upload with
the Arduino IDE (board "ESP32 Dev Module", library "ThingSpeak"). Modbus RTU, 4800 baud, address 1.

## Run locally

```bash
# model API (Python 3.11)
cd api && pip install -r requirements.txt && uvicorn app:app --port 8000

# web app (Node 20+)
cd web && cp .env.example .env.local   # fill in the values
npm install && npm run dev
```

Environment variables (`web/.env.local`, or the Vercel project settings):

| Name | What |
|---|---|
| `THINGSPEAK_CHANNEL_ID` | ThingSpeak channel of the soil probe |
| `THINGSPEAK_READ_KEY` | its read API key (server-side only) |
| `NEXT_PUBLIC_MODEL_API_URL` | base URL of the model API, e.g. the Render service URL |

Replay data: after recording a session, run `node scripts/export-replay.mjs --since <ISO time>` in `web/`
and commit `web/data/replay.json`.

## Data and honesty notes

- Yield data: Bangladesh Bureau of Statistics (BBS), *45 years Agriculture Statistics of Major Crops*,
  2013–2021, 64 districts × Aus, Aman, Boro rice and wheat.
- Model inputs: year, area, last season's yield, district, crop. Weather was tested and did not help.
- Year-by-year test 2017–2021: model MAE 0.222 t/ha vs "same as last season" 0.217, about a tie;
  the model is ahead in 2020–21 (0.185 vs 0.198).
- Probe N/P/K are not used for doses: cheap probes disagree with lab soil tests.
