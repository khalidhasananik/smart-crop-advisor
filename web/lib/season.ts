// Crop names exactly as the model API returns them.
export const CROPS = ["Aus Rice", "Aman Rice", "Boro Rice", "Wheat"] as const;
export type Crop = (typeof CROPS)[number];

// Growing-season windows used in Meeting 5 (months 1-12, inclusive).
export const SEASON: Record<Crop, { from: number; to: number }> = {
  "Aus Rice": { from: 4, to: 7 },
  "Aman Rice": { from: 7, to: 11 },
  "Boro Rice": { from: 1, to: 4 },
  Wheat: { from: 1, to: 3 },
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Crops whose window contains the given month (1-12). */
export function cropsInSeason(month: number): Crop[] {
  return CROPS.filter((c) => month >= SEASON[c].from && month <= SEASON[c].to);
}

export function shortCrop(c: Crop): string {
  return c.replace(" Rice", "");
}

/** The crop whose window starts soonest after this month (wrapping into next year). */
export function nextCrop(month: number): Crop {
  const ahead = (c: Crop) => (SEASON[c].from - month + 12) % 12 || 12;
  return [...CROPS].sort((a, b) => ahead(a) - ahead(b))[0];
}
