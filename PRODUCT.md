# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Next.js on Vercel (`web/`, not yet built). Model served separately by a FastAPI service on a Hugging Face Space (`api/`). No Streamlit. Decided 2026-11-27.

## Users
Primary: university faculty judging an ML course project, watching it live on a projector while the student (a self-described ML beginner) presents and explains each screen. Secondary: competition judges at the 6 Dec 2026 showcase. The imagined end user the product speaks for is a Bangladeshi rice/wheat farmer or a DAE extension officer, but no farmer uses it in this phase.

## Product Purpose
"Smart Crop Advisor": one place that joins three things for a field in Bangladesh: live soil readings from a 7-in-1 probe, a yield forecast from an ML model (with a per-prediction explanation), and a sourced fertilizer recommendation. Success = the faculty see a working, honest, end-to-end system and the presenter can explain every number on screen.

## Positioning
Honest by construction. The forecast is always shown next to the no-ML baseline ("same as last year") and its typical error; the fertilizer advice comes from the BARC Fertilizer Recommendation Guide 2024, not from an LLM or a model; the probe's N/P/K are labelled indicative because published tests show cheap probes disagree with lab values. Few student dashboards admit their limits on screen; this one does.

## Operating Context
- Shown on a laptop through a projector, driven by the presenter, with faculty asking questions mid-demo.
- Sensor: ESP32 + 7-in-1 soil probe → ThingSpeak channel (fields: humidity/moisture %, temperature °C, EC µS/cm, pH, N/P/K ppm, RSSI dBm). The live feed may be offline during a demo, so a replay of recorded readings must exist.
- Model API: `GET /meta`, `GET /history?district=&crop=`, `POST /predict` → yield t/ha, production, SHAP contributions. Typical error about 0.19 t/ha.
- Data: 64 districts × 4 crops (Aus, Aman, Boro rice; Wheat) × 2013–2021.

## Capabilities and Constraints
- Three screens: **Field** (live soil + replay fallback), **Forecast** (yield + SHAP "why"), **Advisor** (fertilizer).
- Advisor inputs follow `research/fertilizer.md` section 2: crop, yield goal, area, soil-test class per nutrient via dropdown (default Medium, stated). Probe pH/EC give warnings only; probe N/P/K are display-only.
- Advisor is labelled "Preliminary guidance, confirm with a soil test / local DAE officer" and always cites "BARC FRG 2024".
- The model uses no weather (weather didn't help in Meetings 4–5). Don't imply it does.
- English only. API keys come from env vars, never hardcoded.

## Brand Commitments
Name: "Smart Crop Advisor" (from the submitted proposal). No logo, no brand colours.

## Evidence on Hand
Real model metrics (`ROADMAP.md` key findings), real BARC tables (`research/fertilizer.md`), the real ThingSpeak sensor hardware. No users, testimonials or field trials exist; never invent any.

## Product Principles
1. Every number on screen can be explained by the presenter in one sentence.
2. Show the baseline and the uncertainty next to every prediction.
3. Cite the source for every recommendation; say plainly what is preliminary.
4. The demo must survive a dead sensor or a slow API (replay, cached results, clear states).

## Accessibility & Inclusion
Projector legibility: large type, high contrast, no meaning carried by colour alone (projectors wash out colour).
