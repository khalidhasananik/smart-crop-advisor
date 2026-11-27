"use client";

import { useEffect, useMemo, useState } from "react";
import { SeasonBand } from "@/components/SeasonBand";
import { useSensor } from "@/components/sensor";
import { SensorLine } from "@/components/Rail";
import { CLASSES, GOALS, NUTRIENT_NAME, recommend, schedule, type Nutrient, type SoilClass } from "@/lib/fertilizer";
import { CROPS, nextCrop, type Crop } from "@/lib/season";
import { soilWarnings } from "@/lib/soil";

const kg = (v: number | null) => (v === null ? "—" : v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US"));

export default function AdvisorPage() {
  const [crop, setCrop] = useState<Crop>("Boro Rice");
  useEffect(() => {
    // Fertilizer is planned for the crop about to be planted, not the one being harvested.
    setCrop(nextCrop(new Date().getMonth() + 1));
  }, []);
  const goals = GOALS[crop];
  const [goalId, setGoalId] = useState(goals[0].id);
  const goal = goals.find((g) => g.id === goalId) ?? goals[0];
  const [area, setArea] = useState("1");
  const [classes, setClasses] = useState<Partial<Record<Nutrient, SoilClass>>>({});
  const s = useSensor();

  useEffect(() => setGoalId(GOALS[crop][0].id), [crop]);

  const areaNum = Number(area) > 0 ? Number(area) : 0;
  const lines = useMemo(() => recommend(goal, classes, areaNum), [goal, classes, areaNum]);
  const plan = schedule(crop);
  const warnings = soilWarnings(s.current);
  const assumed = lines.filter((l) => !classes[l.nutrient]).length;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Advisor</h1>
          <p className="lede">How much of which fertilizer, and when, from the BARC guide.</p>
        </div>
      </header>

      <p className="banner" role="note">
        <strong>Preliminary guidance.</strong> Confirm with a soil test or your local DAE officer before you buy fertilizer.
      </p>

      <SeasonBand
        focus={crop}
        pins={plan.splits.map((p) => ({ label: p.label, at: p.at, title: `${p.label}. ${p.when}` }))}
        caption="Numbered pins: when each application goes on. Positions are approximate; the guide gives growth stages, not dates."
      />

      <div className="advisor">
        <section className="sheet" aria-label="Field and soil">
          <div className="sheet__head">
            <h2>Your field</h2>
          </div>
          <div className="controls controls--stack">
            <label className="field">
              <span>Crop</span>
              <select value={crop} onChange={(e) => setCrop(e.target.value as Crop)}>
                {CROPS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {goals.length > 1 ? (
              <label className="field">
                <span>Yield goal</span>
                <select value={goal.id} onChange={(e) => setGoalId(e.target.value)}>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <small>{goal.varieties}</small>
              </label>
            ) : (
              <div className="field">
                <span>Yield goal</span>
                <p className="field__static">{goal.label}</p>
                <small>{goal.varieties}</small>
              </div>
            )}
            <label className="field">
              <span>Area</span>
              <span className="field__unit">
                <input inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} />
                <em>ha</em>
              </span>
              <small>1 ha ≈ 7.5 bigha</small>
            </label>
          </div>

          <h3 className="sub">Soil-test class</h3>
          <p className="hint">From a lab or SRDI soil report. Without one, every nutrient is assumed Medium.</p>
          <table className="classes">
            <tbody>
              {lines.map((l) => (
                <tr key={l.nutrient}>
                  <th scope="row">{NUTRIENT_NAME[l.nutrient]}</th>
                  <td>
                    <select
                      aria-label={`${NUTRIENT_NAME[l.nutrient]} soil-test class`}
                      value={l.soilClass}
                      onChange={(e) => setClasses((c) => ({ ...c, [l.nutrient]: e.target.value as SoilClass }))}
                    >
                      {CLASSES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                  <td className="classes__tag">{classes[l.nutrient] ? "" : "assumed"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {Object.keys(classes).length > 0 && (
            <button type="button" className="btn btn--quiet" onClick={() => setClasses({})}>
              Reset all to Medium
            </button>
          )}
        </section>

        <div className="advisor__out">
          <section className="sheet" aria-label="Recommendation">
            <div className="sheet__head">
              <h2>Fertilizer for {areaNum ? `${areaNum.toLocaleString("en-US")} ha` : "your field"}</h2>
              {assumed > 0 && <span className="muted">{assumed === lines.length ? "all classes assumed Medium" : `${assumed} class${assumed > 1 ? "es" : ""} assumed Medium`}</span>}
            </div>
            <table className="dose">
              <thead>
                <tr>
                  <th scope="col">Nutrient</th>
                  <th scope="col" className="num">
                    Nutrient kg/ha
                  </th>
                  <th scope="col">Apply as</th>
                  <th scope="col" className="num">
                    Product kg/ha
                  </th>
                  <th scope="col" className="num">
                    For this field, kg
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.nutrient}>
                    <th scope="row">
                      {NUTRIENT_NAME[l.nutrient]}
                      <small>{l.soilClass}</small>
                    </th>
                    <td className="num" data-label="Nutrient kg/ha">
                      {l.dose === null ? "not listed" : kg(l.dose)}
                      {l.range && <small>range {l.range[0]}–{l.range[1]}</small>}
                    </td>
                    <td data-label="Apply as">{l.product ? `${l.product.name} (${l.product.pct}%)` : l.dose ? "no product in the guide's table" : "—"}</td>
                    <td className="num strong" data-label="Product kg/ha">{l.productPerHa !== null && l.dose ? kg(l.productPerHa) : "—"}</td>
                    <td className="num strong" data-label="For this field, kg">{l.productForField !== null && l.dose && areaNum ? kg(l.productForField) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {goal.notes?.map((n) => (
              <p key={n} className="hint">
                {n}
              </p>
            ))}
            {goal.organicTip && <p className="tip">The guide also recommends 2 t/ha of organic fertilizer (cow dung or compost) where available.</p>}
            <p className="credits">
              Source: BARC Fertilizer Recommendation Guide 2024, section 7.1 and Appendix 2. Dose = midpoint of the guide&rsquo;s range for the
              chosen class. Product kg = nutrient kg ÷ nutrient %.
            </p>
          </section>

          <section className="sheet" aria-label="When to apply">
            <div className="sheet__head">
              <h2>When to apply</h2>
            </div>
            <ol className="splits">
              {plan.splits.map((p) => (
                <li key={p.label}>
                  <span className="pin">{p.label}</span>
                  <div>
                    <strong>{p.when}</strong>
                    <span>{p.what}</span>
                  </div>
                </li>
              ))}
            </ol>
            {plan.extra.length > 0 && (
              <ul className="notes">
                {plan.extra.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <p className="credits">Source: BARC FRG 2024, section 7.1 (transplanted rice; irrigated wheat).</p>
          </section>

          <section className="sheet" aria-label="What the probe says">
            <div className="sheet__head">
              <h2>What the probe says</h2>
              <SensorLine tone="ink" />
            </div>
            {!s.current ? (
              <p className="empty">No probe reading available, so there are no soil warnings. The doses above don&rsquo;t depend on it.</p>
            ) : warnings.length === 0 ? (
              <p className="ok">
                pH {s.current.ph?.toFixed(1) ?? "—"} and EC {s.current.ec != null ? Math.round(s.current.ec) : "—"} µS/cm: no pH or salinity warning.
              </p>
            ) : (
              <ul className="warnings">
                {warnings.map((w) => (
                  <li key={w.title}>
                    <strong>{w.title}</strong>
                    <span>{w.detail}</span>
                  </li>
                ))}
              </ul>
            )}
            {s.current && (
              <p className="hint">
                Probe N {s.current.n ?? "—"}, P {s.current.p ?? "—"}, K {s.current.k ?? "—"} ppm, shown for reference only. They are not used for the
                doses because cheap probes disagree with lab tests.
              </p>
            )}
            <p className="credits">pH and salinity bands: SRDI classes, BARC FRG 2024 appendices 14–15.</p>
          </section>
        </div>
      </div>
    </>
  );
}
