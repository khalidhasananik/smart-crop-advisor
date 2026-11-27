"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprout, LineChart, ClipboardList } from "lucide-react";
import { ago, useSensor } from "./sensor";
import { StatusMark } from "./StatusMark";

const NAV = [
  { href: "/field", label: "Field", hint: "Soil now", Icon: Sprout },
  { href: "/forecast", label: "Forecast", hint: "Yield this season", Icon: LineChart },
  { href: "/advisor", label: "Advisor", hint: "Fertilizer plan", Icon: ClipboardList },
];

export function Rail() {
  const path = usePathname();
  const s = useSensor();
  return (
    <nav className="rail" aria-label="Main">
      <Link href="/field" className="rail__brand">
        Smart Crop
        <br />
        Advisor
      </Link>
      <ul className="rail__nav">
        {NAV.map(({ href, label, hint, Icon }) => {
          const active = path?.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {label}
                  <small>{hint}</small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="rail__sensor">
        <span className="rail__label">Soil probe</span>
        <SensorLine />
        <span className="rail__meta">{s.mode === "replay" ? "Showing a recording" : `Last post ${ago(s.lastPostAt, s.now)}`}</span>
      </div>
    </nav>
  );
}

export function SensorLine({ tone = "paper" }: { tone?: "paper" | "ink" }) {
  const s = useSensor();
  if (s.mode === "replay") return <StatusMark kind="square" label="Replay" tone={tone === "paper" ? "paper" : "ochre"} />;
  switch (s.liveStatus) {
    case "live":
      return <StatusMark kind="filled" label="Live" tone={tone} />;
    case "stale":
      return <StatusMark kind="hollow" label="Not posting" tone={tone} />;
    case "silent":
      return <StatusMark kind="struck" label="Probe silent" tone={tone} />;
    case "offline":
      return <StatusMark kind="struck" label="Can't reach ThingSpeak" tone={tone} />;
    case "not-configured":
      return <StatusMark kind="struck" label="Channel not set" tone={tone} />;
    default:
      return <StatusMark kind="hollow" label="Connecting…" tone={tone} />;
  }
}
