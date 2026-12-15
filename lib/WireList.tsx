"use client";
import { useEffect, useMemo, useState } from "react";

export type WireRow = {
  id: string; n: string; c: string; from: string; to: string; does: string; note?: string;
  refs: { href: string; label: string }[]; m998: { place?: string; href?: string; label?: string };
};

/** Every entry is in the page without JavaScript; typing only hides the ones that do not match. */
export function WireList({ rows, circuits }: { rows: WireRow[]; circuits: string[] }) {
  const [q, setQ] = useState("");
  // A link to one wire (#w-569b) must never land on a filtered-out entry.
  useEffect(() => { const clear = () => setQ(""); window.addEventListener("hashchange", clear); return () => window.removeEventListener("hashchange", clear); }, []);
  const term = q.trim().toLowerCase();
  const hit = useMemo(() => {
    if (!term) return null;
    const byNumber = rows.filter((r) => r.n.toLowerCase().startsWith(term));
    const words = term.split(/\s+/);
    return new Set((byNumber.length ? byNumber : rows.filter((r) => { const t = `${r.n} ${r.c} ${r.from} ${r.to} ${r.does}`.toLowerCase(); return words.every((w) => t.includes(w)); })).map((r) => r.id));
  }, [term, rows]);
  return (
    <>
      <div className="finder">
        <label htmlFor="wire-q" className="mono">Wire number or part</label>
        <input id="wire-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="569B, fuel solenoid, horn" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        <p className="mono" role="status">{hit ? `${hit.size} of ${rows.length} wires` : `${rows.length} wires`}</p>
      </div>
      {hit?.size === 0 && <p style={{ margin: 0, maxWidth: "65ch" }}>No entry for that yet. This list covers starting, run power, injection pump, glow plugs, gauges, lights, charging and grounds. Trailer, heater, winch and radio wiring are not in it.</p>}
      {circuits.map((c) => {
        const list = rows.filter((r) => r.c === c);
        return (
          <section key={c} className="wires" hidden={!!hit && !list.some((r) => hit.has(r.id))}>
            <h2>{c}</h2>
            {list.map((r) => (
              <div key={r.id} id={r.id} className="wire" hidden={!!hit && !hit.has(r.id)}>
                <h3>{r.n}</h3>
                <div>
                  <p className="run"><span>{r.from}</span> <b aria-hidden="true">→</b><span className="sr"> to </span> <span>{r.to}</span></p>
                  <p>{r.does}</p>
                  {r.note && <p className="mono">Note: {r.note}</p>}
                  <p className="mono">
                    Source: {r.refs.map((x, i) => <span key={x.label}>{i > 0 && ", "}<a href={x.href}>{x.label}</a></span>)}
                    . M998 series: {r.m998.place && `TM 9-2320-280-20-1 ${r.m998.place}`}{r.m998.place && r.m998.href && ", "}{r.m998.href && <a href={r.m998.href}>{r.m998.label}</a>}
                  </p>
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}
