"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CORE, megabytes, pause, remove, save, useOffline } from "./offline";

/** iPhone and iPad in a browser tab. iPadOS calls itself a Mac, but Macs have no touch screen. */
const inAppleTab = () =>
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
  !window.matchMedia("(display-mode: standalone)").matches;

/** Safari keeps the Home Screen app's files apart from its own, so the order matters. */
export function AppleNote() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(inAppleTab()), []);
  if (!show) return null;
  return <p className="off-note"><strong>On iPhone and iPad:</strong> tap Share, then Add to Home Screen, and save from the app that adds. Manuals saved here in the browser do not carry over to it, and Safari can clear them after a week without a visit.</p>;
}

/** Save, progress, update and remove for one manual. */
export function SaveControl({ id, label }: { id: string; label: string }) {
  const s = useOffline();
  const info = s.index?.sets[id], have = s.saved[id], job = s.job?.id === id ? s.job : null, waiting = s.queue.includes(id);
  if (!s.ready) return <p className="mono off-state">Checking this device</p>;
  if (!s.supported) return <p className="mono off-state">This browser cannot save pages</p>;
  const stale = !!have?.done && !!info && info.version !== have.version;
  const coreToo = id !== CORE && !s.saved[CORE]?.done ? (s.index?.sets[CORE].bytes ?? 0) + (s.index?.assetBytes ?? 0) : 0;
  const error = s.error?.id === id ? s.error.text : null;
  const pct = job ? Math.floor((job.done / job.total) * 100) : 0;
  return (
    <div className="off-control">
      {job ? (
        <>
          <progress max={100} value={pct} aria-label={`Saving ${label}`} />
          <p className="mono off-state">Saving: {pct}% of {megabytes(job.total)}. Keep this page open.</p>
          <button type="button" className="more" onClick={() => pause(id)}>Stop</button>
        </>
      ) : waiting ? (
        <><p className="mono off-state">Waiting for the one before it</p><button type="button" className="more" onClick={() => pause(id)}>Cancel</button></>
      ) : (
        <>
          <p className="mono off-state" role="status">
            {have?.done ? <><span className="off-dot" />Saved on this device, {megabytes(have.bytes)}{stale && ". A newer version is out"}</>
              : have ? "Partly saved" : info ? `${megabytes(info.bytes + coreToo)}${coreToo ? ` with search and quick reference (${megabytes(coreToo)}, once)` : ""}` : "Connect to see the size"}
          </p>
          <div className="off-buttons">
            {(!have?.done || stale) && <button type="button" className="more" disabled={!s.online || !info} onClick={() => void save(id)} aria-label={`${have?.done ? "Update" : have ? "Finish saving" : "Save"} ${label}`}>{have?.done ? "Update" : have ? "Finish saving" : "Save for offline"}</button>}
            {have && id !== CORE && <button type="button" className="more" onClick={() => void remove(id)} aria-label={`Remove ${label} from this device`}>Remove</button>}
          </div>
        </>
      )}
      {error && <p className="off-error" role="alert">{error}</p>}
    </div>
  );
}

/** The box on a manual's own page. */
export function OfflineBox({ id, number }: { id: string; number: string }) {
  return (
    <section className="off-box" aria-label="Save for offline">
      <strong>Use it with no signal</strong>
      <SaveControl id={id} label={number} />
      <AppleNote />
      <Link href="/offline/" className="mono">What you have saved</Link>
    </section>
  );
}
