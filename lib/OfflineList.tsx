"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppleNote, SaveControl } from "./OfflineSave";
import { CORE, megabytes, useOffline } from "./offline";

type Row = { id: string; number: string; title: string; href: string };

export function OfflineList({ rows }: { rows: Row[] }) {
  const s = useOffline();
  const [missing, setMissing] = useState<string | null>(null);
  useEffect(() => setMissing(new URLSearchParams(window.location.search).get("missing")), []);
  const kept = rows.filter((r) => s.saved[r.id]), rest = rows.filter((r) => !s.saved[r.id]);
  const total = Object.values(s.saved).reduce((n, x) => n + x.bytes, 0);
  const item = (r: Row) => (
    <li key={r.id}>
      <Link href={r.href}><span className="mono">{r.number}</span><strong>{r.title}</strong></Link>
      <SaveControl id={r.id} label={r.number} />
    </li>
  );
  return (
    <>
      {missing && <p className="off-error" role="alert">That page is not saved on this device: <span className="mono">{missing}</span>. It opens again when you have signal.</p>}
      <AppleNote />
      {s.ready && !s.online && <p className="off-note">No signal right now. Saved manuals, search, troubleshooting and the reference pages still work.</p>}
      {kept.length > 0 && (
        <section className="sec" aria-label="Saved">
          <h2>On this device</h2>
          <p className="mono off-state">{kept.length} {kept.length === 1 ? "manual" : "manuals"}, {megabytes(total)}</p>
          <ul className="off-list">
            {kept.map(item)}
            {s.saved[CORE] && <li><div><span className="mono">Saved with your first manual</span><strong>Search, troubleshooting, wires, codes, DCA pinout and glossary</strong></div><SaveControl id={CORE} label="search and quick reference" /></li>}
          </ul>
        </section>
      )}
      {rest.length > 0 && (
        <section className="sec" aria-label="Not saved">
          <h2>{kept.length ? "More manuals" : "Pick your manuals"}</h2>
          <ul className="off-list">{rest.map(item)}</ul>
        </section>
      )}
    </>
  );
}
