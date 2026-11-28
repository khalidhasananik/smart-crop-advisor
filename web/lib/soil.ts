// Soil probe readings and their classes (research/fertilizer.md section 6).

export type Reading = {
  at: string; // ISO time
  moisture: number | null; // %
  temperature: number | null; // °C
  ec: number | null; // µS/cm (bulk soil EC)
  ph: number | null;
  n: number | null; // ppm, indicative only
  p: number | null;
  k: number | null;
  rssi: number | null; // dBm
};

/** The probe's Modbus "no reading" values come through as 65535 or 6553.5. */
export function isSentinel(v: number): boolean {
  return v >= 6553 || Number.isNaN(v);
}

export function parseField(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const v = Number(raw);
  if (Number.isNaN(v) || isSentinel(v)) return null;
  return v;
}

/**
 * True when the radio posted a row but the probe itself returned nothing: either its
 * "no reading" values (65535) or an all-zero frame (a garbled reply; soil pH is never 0).
 */
export function probeSilent(r: Reading): boolean {
  return [r.moisture, r.ec, r.ph, r.n, r.p, r.k].every((v) => v === null || v === 0);
}

// SRDI pH classes (FRG 2024, Appendix 14)
export function phClass(ph: number): string {
  if (ph < 4.5) return "very strongly acidic";
  if (ph <= 5.5) return "strongly acidic";
  if (ph <= 6.5) return "slightly acidic";
  if (ph <= 7.3) return "neutral";
  if (ph <= 8.4) return "slightly alkaline";
  if (ph <= 9.0) return "strongly alkaline";
  return "very strongly alkaline";
}

// SRDI salinity classes (FRG 2024, Appendix 15), dS/m; probe gives µS/cm bulk EC.
export function ecClass(ecUs: number): string {
  const ds = ecUs / 1000;
  if (ds <= 2) return "non-saline";
  if (ds <= 4) return "very slightly saline";
  if (ds <= 8) return "slightly saline";
  if (ds <= 12) return "moderately saline";
  if (ds <= 16) return "strongly saline";
  return "very strongly saline";
}

export type Warning = { title: string; detail: string };

export function soilWarnings(r: Reading | null): Warning[] {
  if (!r) return [];
  const w: Warning[] = [];
  if (r.ph !== null && r.ph < 5.5)
    w.push({
      title: `pH ${r.ph.toFixed(1)}: ${phClass(r.ph)}`,
      detail: "Liming may help. The guide's liming target is pH 6.5 to 7.0. Confirm with a lab pH test first.",
    });
  if (r.ph !== null && r.ph > 8.4)
    w.push({
      title: `pH ${r.ph.toFixed(1)}: ${phClass(r.ph)}`,
      detail: "Alkaline soil can lock up zinc and phosphorus. Ask the local DAE officer before applying.",
    });
  if (r.ec !== null && r.ec > 2000)
    w.push({
      title: `EC ${Math.round(r.ec)} µS/cm: possible salinity`,
      detail: "The probe measures bulk EC, not the lab's saturated-paste EC, so treat this as a hint. A salinity test will confirm it.",
    });
  return w;
}

// The board posts every 10 min, so a reading counts as current for 1.5 intervals.
export const STALE_AFTER_MS = 15 * 60 * 1000;
