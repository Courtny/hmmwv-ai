"use client";
import { useState } from "react";
import Link from "next/link";
import type { Circuit, Run, Part } from "./electrical";

/** What the page passes in for each numbered wire (from lib/wires.ts). */
export type WireInfo = { from: string; to: string; does: string; href: string };

const KIND: Record<Run["kind"], string> = { heavy: "Battery cable", feed: "Power feed", signal: "Signal", ground: "Ground" };
const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
const mid = (pts: [number, number][]): [number, number] => {
  let best = 0, at: [number, number] = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d > best) { best = d; at = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; }
  }
  return at;
};

/**
 * A circuit as boxes and numbered wires. Pick a switch position to see which wires are live; live wires
 * show current moving from the source to the load. Tap a wire or a part for what it is and what to expect there.
 */
export default function CircuitDiagram({ circuit, wires }: { circuit: Circuit; wires: Record<string, WireInfo> }) {
  const [state, setState] = useState(circuit.states[0].id);
  const [pick, setPick] = useState<{ run?: Run; part?: Part } | null>(null);
  const st = circuit.states.find((s) => s.id === state)!;
  const live = (r: Run) => r.live.includes(state);
  const label = (r: Run) => r.wire ?? r.name!;
  const reading = (r: Run) => {
    if (!live(r)) return r.kind === "ground" ? "Open. No current in this position." : "Dead in this position. Expect no voltage.";
    return r.reads?.[state] ?? r.says ?? (r.kind === "ground" ? "Ground. Expect no voltage here, and continuity to the body or engine." : "Battery voltage");
  };
  const run = pick?.run, part = pick?.part, info = run?.wire ? wires[run.wire] : undefined;
  return (
    <div className="ckt">
      <div className="ckt-states" role="group" aria-label="Switch position">
        {circuit.states.map((s) => <button key={s.id} type="button" aria-pressed={s.id === state} onClick={() => setState(s.id)}>{s.label}</button>)}
      </div>
      <p className="ckt-note" aria-live="polite">{st.note}</p>
      <div className="ckt-sheet">
        <svg viewBox="0 0 860 600" role="img" aria-label={`${circuit.title}, switch position ${st.label}. Live: ${circuit.runs.filter(live).map(label).join(", ") || "nothing"}.`}>
          {circuit.runs.map((r) => (
            <g key={r.id} className={`ckt-run k-${r.kind}${live(r) ? " live" : ""}${run?.id === r.id ? " sel" : ""}`}>
              <path d={path(r.pts)} className="ckt-wire" />
              {live(r) && r.kind !== "ground" && <path d={path(r.pts)} className="ckt-flow" />}
              <path d={path(r.pts)} className="ckt-hit" tabIndex={0} role="button" aria-label={`${r.wire ? "Wire " : ""}${label(r)}: ${reading(r)}`}
                onClick={() => setPick({ run: r })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick({ run: r }); } }} />
            </g>
          ))}
          {circuit.parts.map((p) => (
            <g key={p.id} className={`ckt-part${part?.id === p.id ? " sel" : ""}`} tabIndex={0} role="button" aria-label={p.label}
              onClick={() => setPick({ part: p })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick({ part: p }); } }}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} />
              <text x={p.x + 10} y={p.y + 22} className="ckt-name">{p.label}</text>
              {p.sub && <text x={p.x + 10} y={p.y + 40} className="ckt-sub">{p.sub}</text>}
              {p.pins?.map(([t, x, y]) => <circle key={`${t}${x}${y}`} cx={x} cy={y} r="4" />)}
            </g>
          ))}
          {circuit.runs.map((r) => { const [x, y] = mid(r.pts), t = label(r), w = t.length * 7 + 10; return (
            <g key={r.id} className={`ckt-tag${live(r) ? " live" : ""}`} aria-hidden="true">
              <rect x={x - w / 2} y={y - 9} width={w} height={18} /><text x={x} y={y + 4} textAnchor="middle">{t}</text>
            </g>); })}
        </svg>
      </div>
      <ul className="ckt-key mono" aria-label="Key">
        <li><i className="k-live" />Live in this position, current moving</li>
        <li><i className="k-ground" />Ground</li>
        <li><i className="k-dead" />Dead in this position</li>
      </ul>
      <div className="ckt-card" aria-live="polite">
        {run ? (<>
          <div className="kicker">{KIND[run.kind]} · {st.label}</div>
          <h3>{run.wire ? `Wire ${run.wire}` : run.name}</h3>
          {info && <p>{info.from} to {info.to.charAt(0).toLowerCase() + info.to.slice(1)}. {info.does}</p>}
          <p><strong>In this position:</strong> {reading(run)}</p>
          {info && <p className="mono"><Link href={info.href}>Wire {run.wire} in the wire lookup</Link></p>}
        </>) : part ? (<>
          <div className="kicker">Part</div>
          <h3>{part.label}</h3>
          <p>{part.note}</p>
        </>) : (<>
          <h3>Tap a wire or a part</h3>
          <p>Pick a switch position above, then tap any wire to see what you should measure on it in that position.</p>
        </>)}
      </div>
    </div>
  );
}
