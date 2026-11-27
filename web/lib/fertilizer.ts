// BARC Fertilizer Recommendation Guide 2024, section 7.1 (pp. 72-75).
// Transcribed in research/fertilizer.md. Values are kg nutrient per hectare.
import type { Crop } from "./season";

export const CLASSES = ["Optimum", "Medium", "Low", "Very low"] as const;
export type SoilClass = (typeof CLASSES)[number];

export type Nutrient = "N" | "P" | "K" | "S" | "Zn" | "Mg" | "B";
type Range = [number, number] | null; // null = not listed in the guide for that class
type Table = Partial<Record<Nutrient, Record<SoilClass, Range>>>;

export type Goal = {
  id: string;
  label: string;
  varieties: string;
  organicTip: boolean;
  table: Table;
  notes?: string[];
};

const r = (a: number, b: number): Range => [a, b];

const BORO_75: Goal = {
  id: "boro-7.5",
  label: "7.5 t/ha yield goal",
  varieties: "BRRI dhan29, 58, 89, 92, 96 …",
  organicTip: true,
  table: {
    N: { Optimum: r(0, 58), Medium: r(59, 116), Low: r(117, 174), "Very low": r(175, 232) },
    P: { Optimum: r(0, 6), Medium: r(7, 12), Low: r(13, 18), "Very low": r(19, 24) },
    K: { Optimum: r(0, 40), Medium: r(41, 80), Low: r(81, 120), "Very low": r(121, 160) },
    S: { Optimum: r(0, 6), Medium: r(7, 12), Low: r(13, 18), "Very low": r(19, 24) },
    Zn: { Optimum: null, Medium: r(0, 1.3), Low: r(1.4, 2.6), "Very low": r(2.7, 3.9) },
  },
};

const BORO_60: Goal = {
  id: "boro-6.0",
  label: "6.0 t/ha yield goal",
  varieties: "BRRI dhan28, 50, 63 …",
  organicTip: false,
  table: {
    // Optimum P is printed as "2" in the guide; shown here as 0-2 and flagged.
    N: { Optimum: r(0, 46), Medium: r(47, 92), Low: r(93, 138), "Very low": r(138, 184) },
    P: { Optimum: r(0, 2), Medium: r(6, 10), Low: r(11, 15), "Very low": r(16, 20) },
    K: { Optimum: r(0, 32), Medium: r(33, 64), Low: r(65, 96), "Very low": r(97, 128) },
    S: { Optimum: r(0, 5), Medium: r(6, 10), Low: r(11, 15), "Very low": r(16, 20) },
    Zn: { Optimum: r(0, 0), Medium: r(0, 1.0), Low: r(1.1, 2.0), "Very low": r(2.1, 3.0) },
  },
  notes: ["Two values in this table look like print errors in the guide (Optimum P “2”, Very low N starting at 138). They are shown as printed."],
};

const AUS_50: Goal = {
  id: "aus-5.0",
  label: "5.0 t/ha yield goal",
  varieties: "BRRI dhan48, 82, 85, 98, 106",
  organicTip: false,
  table: {
    N: { Optimum: r(0, 24), Medium: r(25, 48), Low: r(49, 72), "Very low": r(73, 96) },
    P: { Optimum: r(0, 4), Medium: r(5, 8), Low: r(9, 12), "Very low": r(13, 16) },
    K: { Optimum: r(0, 22), Medium: r(23, 44), Low: r(45, 66), "Very low": r(67, 88) },
    S: { Optimum: r(0, 3), Medium: r(4, 6), Low: r(7, 9), "Very low": r(10, 12) },
    Zn: { Optimum: null, Medium: r(0, 0.7), Low: r(0.8, 1.4), "Very low": r(1.5, 2.1) },
  },
};

const AMAN_60: Goal = {
  id: "aman-6.0",
  label: "6.0 t/ha yield goal (T. Aman)",
  varieties: "BRRI dhan72, 73, 87, 93, 94, 95, 103 …",
  organicTip: false,
  table: {
    N: { Optimum: r(0, 30), Medium: r(31, 60), Low: r(61, 90), "Very low": r(91, 120) },
    P: { Optimum: r(0, 5), Medium: r(6, 10), Low: r(11, 15), "Very low": r(16, 20) },
    K: { Optimum: r(0, 27), Medium: r(28, 54), Low: r(55, 81), "Very low": r(82, 108) },
    S: { Optimum: r(0, 4), Medium: r(5, 8), Low: r(9, 12), "Very low": r(13, 16) },
    Zn: { Optimum: null, Medium: r(0, 0.9), Low: r(1.0, 1.8), "Very low": r(1.9, 2.7) },
  },
};

const WHEAT_45: Goal = {
  id: "wheat-4.5",
  label: "4.5 t/ha yield goal (irrigated)",
  varieties: "BARI Gom 25-33, BWMRI Gom 1-5",
  organicTip: true,
  table: {
    N: { Optimum: r(0, 40), Medium: r(41, 80), Low: r(81, 120), "Very low": r(121, 160) },
    P: { Optimum: r(0, 10), Medium: r(11, 20), Low: r(21, 30), "Very low": r(31, 40) },
    K: { Optimum: r(0, 30), Medium: r(31, 60), Low: r(61, 90), "Very low": r(91, 120) },
    S: { Optimum: r(0, 5), Medium: r(6, 10), Low: r(11, 15), "Very low": r(16, 20) },
    Mg: { Optimum: null, Medium: r(0, 4), Low: r(4, 8), "Very low": r(7, 12) },
    Zn: { Optimum: null, Medium: r(0, 1.3), Low: r(1.4, 2.6), "Very low": r(2.7, 3.9) },
    B: { Optimum: null, Medium: r(0, 1.0), Low: r(1.1, 2.0), "Very low": r(2.1, 3.0) },
  },
};

export const GOALS: Record<Crop, Goal[]> = {
  "Boro Rice": [BORO_75, BORO_60],
  "Aus Rice": [AUS_50],
  "Aman Rice": [AMAN_60],
  Wheat: [WHEAT_45],
};

// FRG 2024 Appendix 2: nutrient content of fertilizer products (%).
export const PRODUCTS: Partial<Record<Nutrient, { name: string; pct: number }>> = {
  N: { name: "Urea", pct: 46 },
  P: { name: "TSP", pct: 20 },
  K: { name: "MoP", pct: 50 },
  S: { name: "Gypsum", pct: 18 },
  Zn: { name: "Zinc sulphate (monohydrate)", pct: 36 },
  B: { name: "Boric acid", pct: 17 },
  // Mg: the guide's product appendix as transcribed has no Mg source; nutrient amount only.
};

export const NUTRIENT_NAME: Record<Nutrient, string> = {
  N: "Nitrogen",
  P: "Phosphorus",
  K: "Potassium",
  S: "Sulphur",
  Zn: "Zinc",
  Mg: "Magnesium",
  B: "Boron",
};

export type Line = {
  nutrient: Nutrient;
  soilClass: SoilClass;
  range: Range;
  dose: number | null; // midpoint, kg/ha nutrient
  product: { name: string; pct: number } | null;
  productPerHa: number | null;
  productForField: number | null;
};

export function productKg(nutrientKg: number, pct: number): number {
  return nutrientKg / (pct / 100);
}

export function recommend(goal: Goal, classes: Partial<Record<Nutrient, SoilClass>>, areaHa: number): Line[] {
  return (Object.keys(goal.table) as Nutrient[]).map((n) => {
    const soilClass = classes[n] ?? "Medium";
    const range = goal.table[n]![soilClass];
    const dose = range ? round1((range[0] + range[1]) / 2) : null;
    const product = PRODUCTS[n] ?? null;
    const productPerHa = dose !== null && product ? productKg(dose, product.pct) : null;
    return {
      nutrient: n,
      soilClass,
      range,
      dose,
      product,
      productPerHa,
      productForField: productPerHa !== null ? productPerHa * areaHa : null,
    };
  });
}

function round1(x: number) {
  return Math.round(x * 10) / 10;
}

// Application timing (FRG 2024, section 7.1)
export type Split = { label: string; when: string; what: string; at: number }; // at = 0..1 inside the crop window

export function schedule(crop: Crop): { splits: Split[]; extra: string[] } {
  if (crop === "Wheat")
    return {
      splits: [
        { label: "1", when: "Final land preparation (basal)", what: "Two-thirds of the urea, all other fertilizers and manure", at: 0 },
        { label: "2", when: "17-21 days after sowing, after the first irrigation", what: "Remaining one-third of the urea", at: 0.3 },
      ],
      extra: [],
    };
  return {
    splits: [
      { label: "1", when: "Basal / after establishment", what: "One-third of the urea, and all TSP, MoP, gypsum, zinc", at: 0 },
      { label: "2", when: "Early tillering", what: "One-third of the urea", at: 0.33 },
      { label: "3", when: "5-7 days before panicle initiation", what: "Last third of the urea", at: 0.62 },
    ],
    extra: [
      "Light soils: apply half of the MoP basal and half with the last urea split.",
      "Sulphur and zinc can be top-dressed later if deficiency symptoms appear.",
      "Urea deep placement (USG/UMG) can save about 30% of urea N in rice.",
    ],
  };
}
