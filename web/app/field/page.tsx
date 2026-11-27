"use client";

import { SeasonBand } from "@/components/SeasonBand";
import { LineChart } from "@/components/LineChart";
import { ago, useSensor } from "@/components/sensor";
import { SensorLine } from "@/components/Rail";
import { ecClass, phClass, type Reading } from "@/lib/soil";

const fmt = (v: number | null, d = 1) => (v === null ? "—" : v.toFixed(d));
const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

export default function FieldPage() {
  const s = useSensor();
  const r = s.current;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Field</h1>
          <p className="lede">What the soil probe in the demo field reads right now.</p>
        </div>
        <fieldset className="seg" aria-label="Data source">
          <label>
            <input type="radio" name="mode" checked={s.mode === "live"} onChange={() => s.setMode("live")} />
            <span>Live</span>
          </label>
          <label>
            <input type="radio" name="mode" checked={s.mode === "replay"} onChange={() => s.setMode("replay")} />
            <span>Replay recording</span>
          </label>
        </fieldset>
      </header>

      <SeasonBand />

      <Notice />

      <section className="sheet" aria-label="Current readings">
        <div className="sheet__head">
          <h2>Readings</h2>
          <span className="sheet__status">
            <SensorLine tone="ink" />
            {r && <span className="muted">reading taken {s.mode === "replay" ? date(r.at) : ago(r.at, s.now)}</span>}
          </span>
        </div>
        <div className="figs">
          <Fig label="Moisture" value={fmt(r?.moisture ?? null, 0)} unit="%" note={r?.moisture != null ? "volumetric" : undefined} />
          <Fig label="Soil temperature" value={fmt(r?.temperature ?? null)} unit="°C" />
          <Fig label="pH" value={fmt(r?.ph ?? null)} unit="" note={r?.ph != null ? phClass(r.ph) : undefined} />
          <Fig label="Conductivity (EC)" value={r?.ec != null ? Math.round(r.ec).toLocaleString("en-US") : "—"} unit="µS/cm" note={r?.ec != null ? ecClass(r.ec) : undefined} />
        </div>
        <div className="figs figs--minor">
          <div className="figs__caption">
            <h3>Probe N · P · K</h3>
            <p>Indicative, not lab-grade. Cheap probes disagree with lab tests, so these are not used for fertilizer doses.</p>
          </div>
          <Fig small label="Nitrogen" value={fmt(r?.n ?? null)} unit="ppm" />
          <Fig small label="Phosphorus" value={fmt(r?.p ?? null)} unit="ppm" />
          <Fig small label="Potassium" value={fmt(r?.k ?? null)} unit="ppm" />
          <Fig small label="Wi-Fi signal" value={r?.rssi != null ? String(r.rssi) : "—"} unit="dBm" />
        </div>
        <p className="credits">
          Source: {s.mode === "replay" ? `${s.replay.source ?? "recording"}, recorded ${date(s.replay.recordedFrom)}` : "ThingSpeak channel, ESP32 + 7-in-1 soil probe"}.
          pH and EC classes: SRDI, via BARC FRG 2024 appendices 14–15. EC is bulk soil EC, indicative.
        </p>
      </section>

      <Trends series={s.series} cursorAt={s.mode === "replay" ? r?.at : undefined} />
    </>
  );
}

function Fig({ label, value, unit, note, small }: { label: string; value: string; unit: string; note?: string; small?: boolean }) {
  return (
    <div className={`fig${small ? " fig--small" : ""}`}>
      <span className="fig__label">{label}</span>
      <span className="fig__value">
        {value}
        {unit && value !== "—" && <span className="fig__unit">{unit}</span>}
      </span>
      {note && <span className="fig__note">{note}</span>}
    </div>
  );
}

function Notice() {
  const s = useSensor();
  if (s.mode === "replay") {
    if (s.replay.readings.length === 0)
      return (
        <div className="notice" role="status">
          <strong>No recording yet.</strong> Record a session with the probe in soil, then run{" "}
          <code>node scripts/export-replay.mjs --since &lt;start time&gt;</code> in <code>web/</code>. Nothing is shown until real
          readings exist.
        </div>
      );
    return (
      <div className="notice notice--replay" role="status">
        <strong>Replay.</strong> Playing back {s.replay.readings.length} real readings recorded {date(s.replay.recordedFrom)}, not live data.
      </div>
    );
  }
  const msg: Partial<Record<typeof s.liveStatus, React.ReactNode>> = {
    silent: (
      <>
        <strong>The board is online but the probe returns no reading.</strong> Check the probe cable and that it is pushed into the soil.
        {s.series.length > 0 ? " The figures below are the last good reading." : ""}
      </>
    ),
    stale: (
      <>
        <strong>The sensor hasn't posted for a while</strong> (last post {ago(s.lastPostAt, s.now)}). Switch it on{s.replay.readings.length > 0 ? ", or use the replay" : ""}.
      </>
    ),
    offline: (
      <>
        <strong>Can't reach ThingSpeak.</strong> Check the internet connection. Retrying every 20 seconds.
      </>
    ),
    "not-configured": (
      <>
        <strong>No channel configured.</strong> Set THINGSPEAK_CHANNEL_ID and THINGSPEAK_READ_KEY in <code>web/.env.local</code>.
      </>
    ),
  };
  const m = msg[s.liveStatus];
  if (!m) return null;
  return (
    <div className="notice notice--warn" role="status">
      {m}
      {s.liveStatus !== "not-configured" && s.replay.readings.length > 0 && (
        <button type="button" className="btn btn--quiet" onClick={() => s.setMode("replay")}>
          Show the recording
        </button>
      )}
    </div>
  );
}

function Trends({ series, cursorAt }: { series: Reading[]; cursorAt?: string }) {
  if (series.length < 2)
    return (
      <section className="sheet" aria-label="Trends">
        <div className="sheet__head">
          <h2>Trend</h2>
        </div>
        <p className="empty">Trends appear once there are at least two good readings.</p>
      </section>
    );
  const t0 = Date.parse(series[0].at);
  const t1 = Date.parse(series[series.length - 1].at);
  const ticks = [0, 1 / 3, 2 / 3, 1].map((f) => {
    const v = t0 + f * (t1 - t0);
    return { value: v, label: new Date(v).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) };
  });
  const pts = (k: keyof Reading) =>
    series.filter((r) => r[k] !== null).map((r) => ({ x: Date.parse(r.at), y: r[k] as number }));
  const cursor = cursorAt ? Date.parse(cursorAt) : undefined;
  const common = { xDomain: [t0, t1] as [number, number], xTicks: ticks, height: 170, cursor };
  return (
    <section className="sheet" aria-label="Trends">
      <div className="sheet__head">
        <h2>Trend</h2>
        <span className="muted">
          {series.length} readings, {ticks[0].label}–{ticks[3].label}
        </span>
      </div>
      <div className="trio">
        <div>
          <h3>Moisture</h3>
          <LineChart {...common} label="Soil moisture over time" points={pts("moisture")} yDomain={[0, 100]} yTicks={[0, 50, 100]} unit="%" />
        </div>
        <div>
          <h3>pH</h3>
          <LineChart {...common} label="Soil pH over time" points={pts("ph")} yDomain={[4, 9]} yTicks={[4, 5.5, 7, 8.5]} unit="pH" />
        </div>
        <div>
          <h3>Conductivity</h3>
          <LineChart {...common} label="Soil EC over time" points={pts("ec")} yDomain={[0, 3000]} yTicks={[0, 1000, 2000, 3000]} unit="µS/cm" formatY={(v) => (v ? `${v / 1000}k` : "0")} />
        </div>
      </div>
    </section>
  );
}
