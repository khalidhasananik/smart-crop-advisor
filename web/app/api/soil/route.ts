import { parseField, type Reading } from "@/lib/soil";

type Feed = Record<string, string | null> & { created_at: string };

function toReading(f: Feed): Reading {
  const rssi = parseField(f.field8);
  return {
    at: f.created_at,
    moisture: parseField(f.field1),
    temperature: parseField(f.field2),
    ec: parseField(f.field3),
    ph: parseField(f.field4),
    n: parseField(f.field5),
    p: parseField(f.field6),
    k: parseField(f.field7),
    rssi: rssi !== null && rssi < 0 ? rssi : null, // real Wi-Fi RSSI is negative
  };
}

export async function GET() {
  const id = process.env.THINGSPEAK_CHANNEL_ID;
  const key = process.env.THINGSPEAK_READ_KEY;
  if (!id || !key) {
    return Response.json({ ok: false, error: "not-configured" }, { status: 500 });
  }
  try {
    const res = await fetch(
      `https://api.thingspeak.com/channels/${encodeURIComponent(id)}/feeds.json?api_key=${encodeURIComponent(key)}&results=60`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return Response.json({ ok: false, error: `thingspeak-${res.status}` }, { status: 502 });
    const data = (await res.json()) as { feeds?: Feed[] };
    const readings = (data.feeds ?? []).map(toReading);
    return Response.json({ ok: true, fetchedAt: new Date().toISOString(), readings });
  } catch {
    return Response.json({ ok: false, error: "unreachable" }, { status: 502 });
  }
}
