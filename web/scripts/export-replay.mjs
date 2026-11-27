// Export a real recording session from ThingSpeak into data/replay.json.
// Usage (from web/):  node scripts/export-replay.mjs [--since 2026-11-28T08:00:00Z] [--until ...]
// Reads THINGSPEAK_CHANNEL_ID and THINGSPEAK_READ_KEY from .env.local. Drops rows where the
// probe returned its "no reading" value (65535 / 6553.5) or an all-zero frame. Never edit the output by hand.
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const since = arg("--since");
const until = arg("--until");

const qs = new URLSearchParams({ api_key: env.THINGSPEAK_READ_KEY, results: "8000" });
if (since) qs.set("start", since.replace("T", " ").replace("Z", ""));
if (until) qs.set("end", until.replace("T", " ").replace("Z", ""));
const res = await fetch(`https://api.thingspeak.com/channels/${env.THINGSPEAK_CHANNEL_ID}/feeds.json?${qs}`);
if (!res.ok) throw new Error(`ThingSpeak answered ${res.status}`);
const { feeds = [] } = await res.json();

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const x = Number(v);
  return Number.isNaN(x) || x >= 6553 ? null : x;
};
const readings = feeds
  .map((f) => {
    const rssi = num(f.field8);
    return {
      at: f.created_at,
      moisture: num(f.field1),
      temperature: num(f.field2),
      ec: num(f.field3),
      ph: num(f.field4),
      n: num(f.field5),
      p: num(f.field6),
      k: num(f.field7),
      rssi: rssi !== null && rssi < 0 ? rssi : null,
    };
  })
  .filter((r) => [r.moisture, r.ec, r.ph, r.n, r.p, r.k].some((v) => v !== null && v !== 0));

if (readings.length === 0) {
  console.error(`No probe readings in that window (${feeds.length} rows, all "no reading"). Nothing written.`);
  process.exit(1);
}
const out = {
  source: `ThingSpeak channel ${env.THINGSPEAK_CHANNEL_ID}`,
  recordedFrom: readings[0].at,
  recordedTo: readings.at(-1).at,
  exportedAt: new Date().toISOString(),
  readings,
};
writeFileSync(new URL("../data/replay.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(`Wrote ${readings.length} readings (${out.recordedFrom} to ${out.recordedTo}), dropped ${feeds.length - readings.length}.`);
