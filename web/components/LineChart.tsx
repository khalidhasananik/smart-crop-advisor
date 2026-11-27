"use client";

import { useEffect, useRef, useState } from "react";

// Plain SVG line chart with real axes. Fixed y-domains are passed in so charts
// of the same quantity always share one scale.

type Pt = { x: number; y: number };

export type ChartProps = {
  points: Pt[];
  yDomain: [number, number];
  yTicks: number[];
  xDomain: [number, number];
  xTicks: { value: number; label: string }[];
  unit: string;
  height?: number;
  label: string; // accessible description
  baseline?: Pt[]; // dashed slate series
  forecast?: { x: number; y: number; err: number; label: string };
  cursor?: number; // x value to mark (replay position)
  formatY?: (v: number) => string;
};

const PAD = { l: 44, r: 24, t: 26, b: 26 };

export function LineChart({ points, yDomain, yTicks, xDomain, xTicks, unit, height = 180, label, baseline, forecast, cursor, formatY = (v) => String(v) }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const sx = (x: number) => PAD.l + ((x - xDomain[0]) / (xDomain[1] - xDomain[0] || 1)) * (W - PAD.l - PAD.r);
  const sy = (y: number) => {
    const c = Math.min(Math.max(y, yDomain[0]), yDomain[1]);
    return H - PAD.b - ((c - yDomain[0]) / (yDomain[1] - yDomain[0])) * (H - PAD.t - PAD.b);
  };
  const path = (ps: Pt[]) => ps.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join("");

  return (
    <div ref={ref} className="chart-wrap">
    <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className="chart__grid" />
          <text x={PAD.l - 8} y={sy(t)} className="chart__tick" textAnchor="end" dominantBaseline="middle">
            {formatY(t)}
          </text>
        </g>
      ))}
      <text x={PAD.l} y={PAD.t - 6} className="chart__unit" textAnchor="start">
        {unit}
      </text>
      {xTicks.map((t) => (
        <text key={t.value} x={sx(t.value)} y={H - 6} className="chart__tick" textAnchor="middle">
          {t.label}
        </text>
      ))}
      {cursor !== undefined && <line x1={sx(cursor)} x2={sx(cursor)} y1={PAD.t} y2={H - PAD.b} className="chart__cursor" />}
      {baseline && baseline.length > 1 && <path d={path(baseline)} className="chart__baseline" />}
      {points.length > 1 && <path d={path(points)} className="chart__line" />}
      {points.length > 0 && points.length < 40 &&
        points.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r="3" className="chart__dot" />)}
      {forecast && (
        <g className="chart__forecast">
          {points.length > 0 && (
            <line x1={sx(points[points.length - 1].x)} y1={sy(points[points.length - 1].y)} x2={sx(forecast.x)} y2={sy(forecast.y)} className="chart__join" />
          )}
          <line x1={sx(forecast.x)} x2={sx(forecast.x)} y1={sy(forecast.y - forecast.err)} y2={sy(forecast.y + forecast.err)} className="chart__err" />
          <line x1={sx(forecast.x) - 6} x2={sx(forecast.x) + 6} y1={sy(forecast.y - forecast.err)} y2={sy(forecast.y - forecast.err)} className="chart__err" />
          <line x1={sx(forecast.x) - 6} x2={sx(forecast.x) + 6} y1={sy(forecast.y + forecast.err)} y2={sy(forecast.y + forecast.err)} className="chart__err" />
          <rect x={sx(forecast.x) - 5} y={sy(forecast.y) - 5} width="10" height="10" className="chart__fpoint" />
          <text x={sx(forecast.x)} y={sy(forecast.y + forecast.err) - 10} className="chart__flabel" textAnchor="middle">
            {forecast.label}
          </text>
        </g>
      )}
    </svg>
    </div>
  );
}
