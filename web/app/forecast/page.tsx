"use client";

import { useEffect, useMemo, useState } from "react";
import { SeasonBand } from "@/components/SeasonBand";
import { LineChart } from "@/components/LineChart";
import { BASELINE_MAE, FORECAST_YEAR, getHistory, getMeta, MODEL_MAE, predict, type HistoryPoint, type Meta, type Prediction } from "@/lib/model";
import { CROPS, type Crop } from "@/lib/season";

const nf = (v: number, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export default function ForecastPage() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [district, setDistrict] = useState("Bogura");
  const [crop, setCrop] = useState<Crop>("Boro Rice");
  const [area, setArea] = useState("");
  const [lag, setLag] = useState("");
  const [result, setResult] = useState<Prediction | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Load the district list; this also wakes a sleeping Space.
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => alive && setSlow(true), 3000);
    getMeta()
      .then((m) => alive && (setMeta(m), setMetaError(null)))
      .catch((e) => alive && setMetaError(e.message))
      .finally(() => clearTimeout(t));
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [attempt]);

  const key = `${district}|${crop}`;
  const known = meta?.last_known[key];

  // Defaults follow the latest year on record for this district and crop.
  useEffect(() => {
    if (!known) return;
    setArea(String(Math.round(known.area)));
    setLag(known.yield.toFixed(2));
  }, [key, known]);

  const areaNum = Number(area);
  const lagNum = Number(lag);
  const valid = !!known && areaNum > 0 && lagNum > 0;

  useEffect(() => {
    if (!meta || !valid) return;
    let alive = true;
    const t = setTimeout(async () => {
      setBusy(true);
      setError(null);
      try {
        const [p, h] = await Promise.all([
          predict({ district, crop, area_ha: areaNum, year: FORECAST_YEAR, last_year_yield: lagNum }),
          getHistory(district, crop),
        ]);
        if (alive) {
          setResult(p);
          setHistory(h);
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      } finally {
        if (alive) setBusy(false);
      }
    }, 450);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [meta, valid, district, crop, areaNum, lagNum]);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Forecast</h1>
          <p className="lede">Expected {FORECAST_YEAR} yield for one district and crop, next to the simplest honest guess.</p>
        </div>
      </header>

      <SeasonBand focus={crop} />

      {!meta && !metaError && (
        <div className="notice" role="status">
          <strong>{slow ? "Waking the model…" : "Connecting to the model…"}</strong>
          {slow && " The free server sleeps when nobody uses it. The first request can take up to a minute."}
        </div>
      )}
      {metaError && (
        <div className="notice notice--warn" role="alert">
          <strong>The model server didn't answer</strong> ({metaError}).{" "}
          <button type="button" className="btn btn--quiet" onClick={() => (setMetaError(null), setSlow(false), setAttempt((a) => a + 1))}>
            Try again
          </button>
        </div>
      )}

      <section className="sheet" aria-label="Inputs">
        <div className="controls">
          <label className="field">
            <span>District</span>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} disabled={!meta}>
              {(meta?.districts ?? [district]).map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Crop</span>
            <select value={crop} onChange={(e) => setCrop(e.target.value as Crop)}>
              {CROPS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Planted area</span>
            <span className="field__unit">
              <input inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} disabled={!known} aria-describedby="area-hint" />
              <em>ha</em>
            </span>
            <small id="area-hint">{known ? `${known.year} area on record: ${nf(known.area)} ha` : " "}</small>
          </label>
          <label className="field">
            <span>Last season&rsquo;s yield</span>
            <span className="field__unit">
              <input inputMode="decimal" value={lag} onChange={(e) => setLag(e.target.value)} disabled={!known} aria-describedby="lag-hint" />
              <em>t/ha</em>
            </span>
            <small id="lag-hint">
              {known ? (known.year < 2021 ? `Latest on record is from ${known.year}, not 2021` : "From 2021, the latest data year") : " "}
            </small>
          </label>
        </div>
        {meta && !known && <p className="empty">No yield records for {crop} in {district}, so the model can&rsquo;t forecast it.</p>}
        {meta && known && !valid && <p className="empty">Enter an area and last season&rsquo;s yield above zero.</p>}
      </section>

      {error && (
        <div className="notice notice--warn" role="alert">
          <strong>Forecast failed:</strong> {error}
        </div>
      )}

      {result && known && (
        <Results result={result} history={history} crop={crop} district={district} area={areaNum} lagYear={known.year} busy={busy} />
      )}
    </>
  );
}

function Results({ result, history, crop, district, area, lagYear, busy }: { result: Prediction; history: HistoryPoint[]; crop: Crop; district: string; area: number; lagYear: number; busy: boolean }) {
  const y = result.yield_t_per_ha;
  const base = result.last_year_yield_used;
  const diff = y - base;
  const contribs = result.explanation.contributions;
  const sum = result.explanation.base_value + contribs.reduce((a, c) => a + c.effect_t_per_ha, 0);
  const maxAbs = Math.max(0.05, ...contribs.map((c) => Math.abs(c.effect_t_per_ha)));

  const words: Record<string, string> = useMemo(
    () => ({
      Crop: `It is ${crop}`,
      District: `It is in ${district}`,
      "Last year yield": `Last season's yield was ${base.toFixed(2)} t/ha`,
      Area: `Planted area is ${nf(area)} ha`,
      Year: `Year ${FORECAST_YEAR} (trend over time)`,
    }),
    [crop, district, base, area],
  );

  return (
    <div className={`results${busy ? " is-updating" : ""}`} aria-busy={busy}>
      <section className="sheet" aria-label="Forecast result">
        <div className="sheet__head">
          <h2>
            {crop}, {district}, {FORECAST_YEAR}
          </h2>
          {busy && <span className="muted">Updating…</span>}
        </div>
        <div className="verdict">
          <div className="verdict__main">
            <span className="fig__label">Model forecast</span>
            <span className="verdict__figure">
              {y.toFixed(2)}
              <span className="fig__unit">t/ha</span>
            </span>
            <span className="fig__note">typical error ±{MODEL_MAE.toFixed(3)} t/ha</span>
          </div>
          <dl className="verdict__side">
            <div>
              <dt>Same as last season</dt>
              <dd>
                {base.toFixed(2)} <small>t/ha</small>
              </dd>
              <span className="fig__note">
                the no-ML baseline{lagYear < 2021 ? `, ${lagYear} data` : ""}; typical error ±{BASELINE_MAE.toFixed(3)}
              </span>
            </div>
            <div>
              <dt>Difference</dt>
              <dd>
                {diff >= 0 ? "+" : "−"}
                {Math.abs(diff).toFixed(2)} <small>t/ha</small>
              </dd>
              <span className="fig__note">{Math.abs(diff) < MODEL_MAE ? "smaller than the typical error" : "larger than the typical error"}</span>
            </div>
            <div>
              <dt>Production</dt>
              <dd>
                {nf(result.production_tonnes)} <small>t</small>
              </dd>
              <span className="fig__note">forecast × {nf(area)} ha</span>
            </div>
          </dl>
        </div>
        <div className="history">
          <h3>Yield on record and the forecast</h3>
          <LineChart
            label={`${crop} yield in ${district}, 2013 to 2021, with the ${FORECAST_YEAR} forecast`}
            points={history.map((h) => ({ x: h.year, y: h.yield }))}
            xDomain={[2013, FORECAST_YEAR]}
            xTicks={Array.from({ length: FORECAST_YEAR - 2012 }, (_, i) => ({ value: 2013 + i, label: String(2013 + i) }))}
            yDomain={[0, 6]}
            yTicks={[0, 2, 4, 6]}
            unit="t/ha"
            height={220}
            forecast={{ x: FORECAST_YEAR, y, err: MODEL_MAE, label: "forecast" }}
          />
          <p className="legend">
            <span className="legend__line" /> recorded (BBS) <span className="legend__square" /> forecast, bar = typical error
          </p>
        </div>
        <p className="credits">
          Model: Random Forest on year, area, last season&rsquo;s yield, district and crop, trained on BBS records 2013–2021. No weather: it
          didn&rsquo;t improve accuracy in testing. Typical error = average miss when testing year by year, 2017–2021: model{" "}
          {MODEL_MAE.toFixed(3)} t/ha, &ldquo;same as last season&rdquo; {BASELINE_MAE.toFixed(3)} t/ha, about a tie. The model is ahead in the
          two most recent years (2020–21: 0.185 vs 0.198), when it had the most history to learn from.
        </p>
      </section>

      <section className="sheet" aria-label="Why this forecast">
        <div className="sheet__head">
          <h2>Why this number</h2>
          <span className="muted">SHAP contributions, t/ha</span>
        </div>
        <ol className="why">
          <li className="why__start">
            <span>Average forecast over all training rows</span>
            <span className="why__bar" />
            <span className="why__val">{result.explanation.base_value.toFixed(2)}</span>
          </li>
          {contribs.map((c) => {
            const v = c.effect_t_per_ha;
            const w = (Math.abs(v) / maxAbs) * 50;
            return (
              <li key={c.feature}>
                <span>{words[c.feature] ?? c.feature}</span>
                <span className="why__bar">
                  <span className={v >= 0 ? "up" : "down"} style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }} />
                </span>
                <span className="why__val">
                  {v >= 0 ? "+" : "−"}
                  {Math.abs(v).toFixed(2)}
                </span>
              </li>
            );
          })}
          <li className="why__total">
            <span>Forecast</span>
            <span className="why__bar" />
            <span className="why__val">{sum.toFixed(2)}</span>
          </li>
        </ol>
        <p className="credits">
          Each line is how much that input moved the forecast up (+) or down (−) from the average. They add up to the forecast. Method: SHAP
          TreeExplainer; district and crop columns are summed into one line each.
        </p>
      </section>
    </div>
  );
}
