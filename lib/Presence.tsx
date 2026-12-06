"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Who is on the site right now, in the bottom-right corner (docs/visitor-presence.md).
 * Heartbeats go to /api/presence/, served by the hmmwv-api project through a rewrite.
 * Under /manuals/ the cluster is hidden, but heartbeats still run.
 */

type Service = { name: string; org: string | null; host: string | null; action: string };
type Visitor = {
  id: string; city: string | null; country: string | null; countryCode: string | null; os: string; browser: string;
  service: Service | null; path: string; referrer: string | null; visits: number; activity: string; activityAt: number; seenAt: number;
};
type State = { visitors: Visitor[]; selfId: string };

const ENDPOINT = "/api/presence/";
const BEAT_MS = 20000;
const SHOWN = 5;

const NATO = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split(" ");
const hex = (id: string, from: number, to: number) => parseInt(id.replace(/-/g, "").slice(from, to), 16) || 0;
/** Flavor only, never identity: the same id always gets the same callsign. */
const callsign = (id: string) => `${NATO[hex(id, 0, 8) % 26]} ${String(hex(id, 8, 12) % 100).padStart(2, "0")}`;
const SHADES = [
  "var(--olive)",
  "color-mix(in srgb, var(--olive) 72%, var(--ink))",
  "color-mix(in srgb, var(--olive) 70%, var(--muted))",
  "color-mix(in srgb, var(--olive) 50%, var(--ink))",
];
const shade = (id: string) => SHADES[hex(id, 12, 16) % SHADES.length];

const flag = (code: string | null) =>
  code ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "";
const favicon = (host: string) => `https://www.google.com/s2/favicons?domain=${host}&sz=32`;

function ago(t: number, now: number) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

/** A link's text, trimmed to what the server accepts. */
const label = (text: string) => text.replace(/[^A-Za-z0-9 .,'’:+#-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();

export function Presence() {
  const pathname = usePathname() || "/";
  const [state, setState] = useState<State | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const root = useRef<HTMLDivElement>(null);
  const activity = useRef("Pageview");
  const busy = useRef(false);
  const queued = useRef<string | null>(null);
  const referrer = useRef<string>("");
  const scrolled = useRef(0);

  /** Heartbeats are serialized: the next starts only once the last response (and its cookie) is in. */
  const send = useRef<(what: string) => Promise<void>>(async () => undefined);
  send.current = async (what: string) => {
    activity.current = what;
    if (busy.current) { queued.current = what; return; }
    busy.current = true;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: location.pathname, referrer: referrer.current, activity: what }),
      });
      if (res.ok) setState(await res.json());
    } catch { /* keep the last list */ }
    busy.current = false;
    const next = queued.current;
    queued.current = null;
    if (next) void send.current(next);
  };

  useEffect(() => {
    try { referrer.current = document.referrer ? new URL(document.referrer).hostname : ""; } catch { referrer.current = ""; }
    // Hidden tabs send nothing (they drop out of the cluster after a minute) and resume when shown.
    const beat = setInterval(() => { if (!document.hidden) void send.current(activity.current); }, BEAT_MS);
    const onVisible = () => { if (!document.hidden) void send.current(activity.current); };
    document.addEventListener("visibilitychange", onVisible);
    const tick = setInterval(() => setNow(Date.now()), 5000);
    const onScroll = () => {
      const page = document.documentElement.scrollHeight - innerHeight;
      const depth = page > 0 ? Math.min(100, Math.round((scrollY / page) * 100)) : 100;
      const step = Math.floor(depth / 25) * 25;
      if (step >= scrolled.current + 25) { scrolled.current = step; void send.current(`Max scroll ${step}%`); }
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || root.current?.contains(a)) return;
      const text = label(a.textContent || a.getAttribute("aria-label") || "");
      if (text) void send.current(`Clicked ${text}`);
    };
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => { clearInterval(beat); clearInterval(tick); removeEventListener("scroll", onScroll); document.removeEventListener("click", onClick, true); document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  // Each page, including client-side navigation, starts with a page view.
  useEffect(() => { scrolled.current = 0; void send.current("Pageview"); }, [pathname]);

  if (!state || !state.visitors.length || pathname.startsWith("/manuals/")) return null;
  const shown = state.visitors.slice(0, SHOWN);
  const more = state.visitors.length - shown.length;
  const current = state.visitors.find((v) => v.id === open);

  return (
    <div ref={root} className="presence" onMouseLeave={() => setOpen(null)}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(null); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(null); }}>
      {current && <Card v={current} self={current.id === state.selfId} now={now} />}
      <div className="presence-marks" aria-label={`${state.visitors.length} on the site now`} role="group">
        {shown.map((v) => (
          <button key={v.id} type="button" className="presence-mark" aria-expanded={open === v.id}
            aria-label={v.id === state.selfId ? "You" : v.service ? v.service.name : callsign(v.id)}
            onMouseEnter={() => setOpen(v.id)} onFocus={() => setOpen(v.id)}>
            <Mark v={v} self={v.id === state.selfId} />
          </button>))}
        {more > 0 && <span className="presence-more">+{more}</span>}
      </div>
    </div>
  );
}

function Mark({ v, self }: { v: Visitor; self: boolean }) {
  const [failed, setFailed] = useState(false);
  if (self) return <span className="presence-you" />;
  if (v.service) return (
    <span className="presence-bot">{v.service.host && !failed &&
      // eslint-disable-next-line @next/next/no-img-element
      <img src={favicon(v.service.host)} alt="" width={16} height={16} onError={() => setFailed(true)} />}</span>);
  return <span className="presence-person" style={{ "--shade": shade(v.id) } as CSSProperties}>{callsign(v.id)[0]}</span>;
}

function Card({ v, self, now }: { v: Visitor; self: boolean; now: number }) {
  const place = v.country ? `from ${flag(v.countryCode)} ${[v.city, v.country].filter(Boolean).join(", ")}` : null;
  const rows: [string, ReactNode][] = v.service
    ? [
        ["Visitor", v.service.org ? `${v.service.name} (${v.service.org})` : v.service.name],
        ["Doing", `${v.service.action} on ${v.path}`],
      ]
    : [
        ["Visitor", `${self ? "You" : callsign(v.id)}${v.visits > 1 ? ` (${v.visits}x repeat viewer)` : ""}`],
        ["Device", `using ${v.os}${v.browser !== "Browser" ? ` in ${v.browser}` : ""}`],
        ["Page", `on ${v.path}`],
        ["From", v.referrer
          // eslint-disable-next-line @next/next/no-img-element
          ? <><img src={favicon(v.referrer)} alt="" width={12} height={12} />{v.referrer}</>
          : "Direct"],
      ];
  if (place) rows.splice(1, 0, ["Place", place]);
  if (!v.service) rows.push(["Doing", v.activity]);
  rows.push(["When", ago(v.activityAt, now)]);
  return (
    <div className="presence-card" role="status">
      {rows.map(([k, val]) => <div key={k} className="presence-row"><span className="mono">{k}</span><span>{val}</span></div>)}
    </div>
  );
}
