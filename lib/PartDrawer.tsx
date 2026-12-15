"use client";

import { useEffect, useState } from "react";
import { Drawer } from "./Drawer";
import type { Alternate, Link, PartField, PartInfo, PartLookup } from "./partLookup";

const ID = "part-drawer";
const OPEN = "part:open";
type Pick = { key: string; field: PartField };
const LABEL: Record<PartField, string> = { nsn: "Stock number", pn: "Part number", cage: "CAGE code", smr: "SMR code" };

/** A printed identifier in a parts list row, as the button that opens the drawer on it. */
export function PartCell({ part, field, children }: { part: string; field: PartField; children: string }) {
  return (
    <button type="button" className="part-key" aria-haspopup="dialog" title={`Look up this ${LABEL[field].toLowerCase().replace("cage", "CAGE").replace("smr", "SMR")}`}
      onClick={() => window.dispatchEvent(new CustomEvent<Pick>(OPEN, { detail: { key: part, field } }))}>
      {children}
    </button>
  );
}

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="part-copy" onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}>
      <span aria-live="polite">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

function Links({ links, what }: { links: Link[]; what: string }) {
  if (!links.length) return null;
  return (
    <ul className="part-links">
      {links.map((l) => (
        <li key={l.label}><a href={l.href} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Search ${l.label} for ${what} (new tab)`}>{l.label} ↗</a></li>
      ))}
    </ul>
  );
}

function Numbers({ parts }: { parts: Alternate[] }) {
  return (
    <ul className="part-alts">
      {parts.map((a, i) => (
        <li key={i}><strong>{a.pn}</strong>{a.maker && <span className="mono">{a.maker}</span>}</li>
      ))}
    </ul>
  );
}

/** One identifier: the printed value, what it means, and where to search for it. */
function Block({ field, value, picked, children }: { field: PartField; value: string; picked: boolean; children: React.ReactNode }) {
  return (
    <section className={`part-block${picked ? " picked" : ""}`} data-field={field} aria-label={LABEL[field]}>
      <h3 className="mono">{LABEL[field]}, as printed</h3>
      <p className="part-value"><span>{value || "None printed"}</span>{value && <Copy text={value} />}</p>
      {children}
    </section>
  );
}

function Detail({ p, field, published, smrFrom }: { p: PartInfo; field: PartField; published: string; smrFrom: string | null }) {
  const { nsn, pn, cage, smr } = p.printed;
  const blocks: Record<PartField, React.ReactNode> = {
    nsn: (
      <Block key="nsn" field="nsn" value={nsn} picked={field === "nsn"}>
        {p.status && <p className={`part-status${p.status.warn ? " warn" : ""}`}><strong>{p.status.label}.</strong> {p.status.text}</p>}
        {p.price && <p>Army price <strong>{p.price.amount}</strong>, effective {p.price.effective}. A government price, not a seller&apos;s.</p>}
        {p.notes.map((n) => <p key={n} className="mono">{n}</p>)}
        <Links links={p.links.nsn} what={nsn} />
        {p.replacements.map((r) => (
          <div key={r.nsn} className="part-replace">
            <h4 className="mono">When stock runs out, use this instead</h4>
            <p className="part-value"><span>{r.nsn}</span><Copy text={r.nsn} /></p>
            {r.parts.length > 0 && <Numbers parts={r.parts} />}
            {r.price && <p className="mono">Army price {r.price}</p>}
            <Links links={r.links} what={r.nsn} />
          </div>
        ))}
        {p.possible.map((x) => (
          <div key={x.nsn} className="part-replace">
            <h4 className="mono">Possible match only</h4>
            <p className="part-value"><span>{x.nsn}</span><Copy text={x.nsn} /></p>
            <p>{x.note}</p>
            <Links links={x.links} what={x.nsn} />
          </div>
        ))}
      </Block>
    ),
    pn: (
      <Block key="pn" field="pn" value={pn} picked={field === "pn"}>
        {p.pnNote && <p>{p.pnNote}</p>}
        <Links links={p.links.pn} what={pn} />
        {p.alternates.length > 0 && (
          <>
            <h4 className="mono">Other current numbers for this stock number</h4>
            <Numbers parts={p.alternates} />
          </>
        )}
      </Block>
    ),
    cage: (
      <Block key="cage" field="cage" value={cage} picked={field === "cage"}>
        {p.maker
          ? <p><strong>{p.maker.name}</strong><br />{p.maker.place}{!p.maker.active && <><br />This CAGE code is no longer active.</>}</p>
          : <p>No company found for this code.</p>}
      </Block>
    ),
    smr: (
      <Block key="smr" field="smr" value={smr} picked={field === "smr"}>
        <dl className="part-smr">
          {p.smr.map((s, i) => (
            <div key={i}><dt className="mono">{s.code}</dt><dd>{s.meaning}</dd></div>
          ))}
        </dl>
        {smrFrom && p.smr.length > 0 && <p className="mono">Meanings as listed in {smrFrom}.</p>}
      </Block>
    ),
  };
  // The identifier that was clicked comes first.
  const order: PartField[] = [field, ...(["nsn", "pn", "cage", "smr"] as PartField[]).filter((f) => f !== field)];
  return (
    <>
      <p className="mono">Item {p.item} · quantity {p.qty || "not printed"}</p>
      <p>{p.description}</p>
      {p.fits && (
        <section className="part-block" aria-label="Fits">
          <h3 className="mono">Fits, from the usable on codes</h3>
          {p.fits.all
            ? <p>Every model this parts list covers. No code is printed, and the manual says that means all models.</p>
            : <p>{p.fits.models.join(", ")}{p.fits.unknown.length > 0 && <>{p.fits.models.length > 0 && ". "}The key does not list {p.fits.unknown.join(", ")}</>}.{p.fits.models.some((x) => x.endsWith("W/W")) && <span className="mono"> W/W is with winch.</span>}</p>}
        </section>
      )}
      {order.map((f) => blocks[f])}
      <p className="mono">
        Printed values come from the parts list. Companies, status, prices and other numbers come from{" "}
        <a href="https://www.dla.mil/Information-Operations/FLIS-Data-Electronic-Reading-Room/" target="_blank" rel="noopener noreferrer">DLA PUB LOG</a>, published {published}.
        Search links open other websites. Confirm fit before you order.
      </p>
    </>
  );
}

/** The one drawer a parts list page shares: every identifier in the list opens it. */
export function PartDrawer({ lookup }: { lookup: PartLookup }) {
  const [pick, setPick] = useState<(Pick & { n: number }) | null>(null);
  useEffect(() => {
    let n = 0;
    const open = (e: Event) => setPick({ ...(e as CustomEvent<Pick>).detail, n: ++n });
    window.addEventListener(OPEN, open);
    return () => window.removeEventListener(OPEN, open);
  }, []);
  useEffect(() => {
    const d = document.getElementById(ID) as HTMLDialogElement | null;
    if (!pick || !d) return;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }, [pick]);
  const part = pick ? lookup.rows[pick.key] : undefined;
  return (
    <Drawer id={ID} kicker="Part lookup" title={part?.name ?? ""}>
      {part && pick && <Detail key={pick.n} p={part} field={pick.field} published={lookup.published} smrFrom={lookup.smrFrom} />}
    </Drawer>
  );
}
