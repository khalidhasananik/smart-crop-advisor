"use client";

import { useEffect, useState } from "react";
import { CROPS, MONTHS, SEASON, shortCrop, type Crop } from "@/lib/season";

export type Pin = { label: string; at: number; title: string }; // at = 0..1 inside the focus crop's window

/**
 * The 12-month crop calendar that heads every screen.
 * - no focus: all four crop windows, today marked (Field)
 * - focus: that crop's window in ochre, the others muted (Forecast, Advisor)
 * - pins: fertilizer splits placed inside the focus window (Advisor)
 */
export function SeasonBand({ focus, pins, caption }: { focus?: Crop; pins?: Pin[]; caption?: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const month = now ? now.getMonth() : -1;
  const todayPos = now ? ((month + (now.getDate() - 0.5) / new Date(now.getFullYear(), month + 1, 0).getDate()) / 12) * 100 : null;
  const rows = focus ? [focus, ...CROPS.filter((c) => c !== focus)] : CROPS;

  const pos = (c: Crop, at: number) => {
    const w = SEASON[c];
    return (((w.from - 1) + at * (w.to - w.from + 1)) / 12) * 100;
  };

  return (
    <figure className="band" aria-label="Crop calendar">
      <div className="band__grid">
        <div className="band__months" aria-hidden="true">
          {MONTHS.map((m, i) => (
            <span key={m} className={i === month ? "is-now" : undefined}>
              {m}
            </span>
          ))}
        </div>
        {rows.map((c) => {
          const w = SEASON[c];
          const isFocus = c === focus;
          return (
            <div key={c} className={`band__row${isFocus ? " is-focus" : ""}${focus && !isFocus ? " is-muted" : ""}`}>
              <span className="band__crop">{shortCrop(c)}</span>
              <div className="band__track">
                <span
                  className="band__window"
                  style={{ left: `${((w.from - 1) / 12) * 100}%`, width: `${((w.to - w.from + 1) / 12) * 100}%` }}
                  title={`${c}: ${MONTHS[w.from - 1]}–${MONTHS[w.to - 1]}`}
                >
                  {isFocus && !pins?.length && `${MONTHS[w.from - 1]}–${MONTHS[w.to - 1]}`}
                </span>
                {isFocus &&
                  pins?.map((p) => (
                    <span key={p.label} className="band__pin" style={{ left: `${pos(c, p.at)}%` }} title={p.title}>
                      {p.label}
                    </span>
                  ))}
              </div>
            </div>
          );
        })}
        {todayPos !== null && (
          <span className="band__today" style={{ left: `calc(var(--band-label) + (100% - var(--band-label)) * ${todayPos / 100})` }}>
            <span>Today</span>
          </span>
        )}
      </div>
      {caption && <figcaption className="credits">{caption}</figcaption>}
    </figure>
  );
}
