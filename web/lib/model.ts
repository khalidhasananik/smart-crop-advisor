// Client for the model API (api/ on a Hugging Face Space). CORS is open, so the
// browser calls it directly; a cold Space can take a while to wake up.

export const MODEL_API = (process.env.NEXT_PUBLIC_MODEL_API_URL ?? "").replace(/\/$/, "");

export type Meta = {
  districts: string[];
  crops: string[];
  model_note: string;
  last_known: Record<string, { year: number; yield: number; area: number }>;
};

export type Prediction = {
  yield_t_per_ha: number;
  production_tonnes: number;
  last_year_yield_used: number;
  typical_error_t_per_ha: number;
  explanation: { base_value: number; contributions: { feature: string; effect_t_per_ha: number }[] };
};

export type HistoryPoint = { year: number; yield: number };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!MODEL_API) throw new Error("NEXT_PUBLIC_MODEL_API_URL is not set");
  const res = await fetch(`${MODEL_API}${path}`, { ...init, signal: AbortSignal.timeout(90_000) });
  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      detail = (await res.json()).detail ?? detail;
    } catch {}
    throw new Error(String(detail));
  }
  return res.json() as Promise<T>;
}

export const getMeta = () => call<Meta>("/meta");
export const getHistory = (district: string, crop: string) =>
  call<{ history: HistoryPoint[] }>(`/history?district=${encodeURIComponent(district)}&crop=${encodeURIComponent(crop)}`).then((r) => r.history);
export const predict = (body: { district: string; crop: string; area_ha: number; year: number; last_year_yield?: number }) =>
  call<Prediction>("/predict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const FORECAST_YEAR = 2022;
// Meeting 5 year-by-year test, 2017-2021 average MAE (Meeting05.md). On 2020-21 alone the
// model did better (0.190 vs 0.198), but the five-year average is the honest headline.
export const MODEL_MAE = 0.222;
export const BASELINE_MAE = 0.217;
