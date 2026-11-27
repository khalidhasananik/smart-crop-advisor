"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { probeSilent, STALE_AFTER_MS, type Reading } from "@/lib/soil";
import replayFile from "@/data/replay.json";
import { MODEL_API } from "@/lib/model";

export type LiveStatus = "loading" | "live" | "stale" | "silent" | "offline" | "not-configured";
export type Mode = "live" | "replay";

type Replay = { source: string | null; recordedFrom: string | null; recordedTo: string | null; readings: Reading[] };
const REPLAY = replayFile as unknown as Replay;
const POLL_MS = 20_000;
const REPLAY_STEP_MS = 2_000;
const LIVE_WINDOW_MS = 6 * 60 * 60 * 1000;

type SensorState = {
  mode: Mode;
  setMode: (m: Mode) => void;
  liveStatus: LiveStatus;
  lastPostAt: string | null; // newest row from the channel, valid or not
  current: Reading | null; // the reading the screens show
  series: Reading[]; // valid readings for charts
  replay: Replay;
  replayIndex: number;
  refresh: () => void;
  now: number;
};

const Ctx = createContext<SensorState | null>(null);

export function SensorProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("live");
  const [rows, setRows] = useState<Reading[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [replayIndex, setReplayIndex] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/soil", { cache: "no-store" });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error ?? "offline");
        return;
      }
      setError(null);
      setRows(data.readings as Reading[]);
    } catch {
      setError("offline");
    }
  }, []);

  useEffect(() => {
    setNow(Date.now());
    load();
    // Wake the model server (a free Space sleeps) before the presenter opens Forecast.
    if (MODEL_API) fetch(`${MODEL_API}/health`).catch(() => {});
    const t = setInterval(load, POLL_MS);
    const c = setInterval(() => setNow(Date.now()), 5_000);
    return () => {
      clearInterval(t);
      clearInterval(c);
    };
  }, [load]);

  useEffect(() => {
    if (mode !== "replay" || REPLAY.readings.length === 0) return;
    const t = setInterval(() => setReplayIndex((i) => (i + 1) % REPLAY.readings.length), REPLAY_STEP_MS);
    return () => clearInterval(t);
  }, [mode]);

  const value = useMemo<SensorState>(() => {
    // Only readings from today's session count as "live"; older rows are history, not the field now.
    const valid = (rows ?? []).filter((r) => !probeSilent(r) && now > 0 && now - Date.parse(r.at) < LIVE_WINDOW_MS);
    const newest = rows && rows.length ? rows[rows.length - 1] : null;
    let liveStatus: LiveStatus = "loading";
    if (error === "not-configured") liveStatus = "not-configured";
    else if (error) liveStatus = "offline";
    else if (newest) {
      if (now - Date.parse(newest.at) > STALE_AFTER_MS) liveStatus = "stale";
      else liveStatus = probeSilent(newest) ? "silent" : "live";
    } else if (rows) liveStatus = "stale";

    const replaySeries = REPLAY.readings.slice(0, replayIndex + 1);
    return {
      mode,
      setMode,
      liveStatus,
      lastPostAt: newest?.at ?? null,
      current: mode === "replay" ? (REPLAY.readings[replayIndex] ?? null) : (valid[valid.length - 1] ?? null),
      series: mode === "replay" ? replaySeries : valid,
      replay: REPLAY,
      replayIndex,
      refresh: load,
      now,
    };
  }, [mode, rows, error, now, replayIndex, load]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSensor(): SensorState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSensor outside SensorProvider");
  return v;
}

export function ago(iso: string | null, now: number): string {
  if (!iso) return "never";
  if (!now) return "…";
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
