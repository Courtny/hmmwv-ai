import Link from "next/link";
import { calloutKind } from "./callouts";
import { ChartBlock } from "./ChartBlock";
import type { Block, Manual, Section } from "./manuals";
import { credit, pdfUrl, show, partsListSections, sectionPath } from "./manuals";
import { proceduresForFigure, procedurePath } from "./procedures";
import { plateFor } from "./plates";
import { PartsPlate } from "./PartsPlate";
import { partKey, partLookupFor, type PartField, type PartLookup } from "./partLookup";
import { PartCell, PartDrawer } from "./PartDrawer";
import { linkDocs } from "./docLinks";

/** One manual section, block by block, as captured from the page text. */
export function ManualBlocks({ m, s }: { m: Manual; s: Section }) {
  // Group consecutive steps into one ordered list.
  const out: (Block | { t: "steps"; items: { n: string; text: string }[] })[] = [];
  for (const b of s.blocks) {
    const last = out[out.length - 1];
    if (b.t === "step" && last?.t === "steps") last.items.push(b);
    else if (b.t === "step") out.push({ t: "steps", items: [b] });
    else out.push(b);
  }
  let printed: string | null = null;
  // Parts lists: traced plates get a column of their own, beside the parts list on wide screens.
  const plated = out.some((b) => b.t === "fig" && plateFor(m.id, b.id));
  const lookup = partLookupFor(m, s);
  const body = (
    <div className="tm-body">
      {out.map((b, i) => {
        switch (b.t) {
          case "page":
            printed = b.printed;
            return (
              <div key={i} className="tm-page mono" id={`p${b.pdf}`}>
                <span>Page {b.printed ?? "unnumbered"}</span>
                <a href={pdfUrl(m, b.pdf)}>PDF page {b.pdf}</a>
              </div>
            );
          case "h":
            return b.level === 2 ? <h2 key={i}>{show(b.text)}</h2> : <h3 key={i}>{show(b.text)}</h3>;
          case "p":
            return <p key={i}>{linkDocs(show(b.text), m.id)}</p>;
          case "steps":
            return (
              <ol key={i} className="tm-steps">
                {b.items.map((x, j) => (
                  <li key={j}><span className="n mono">{x.n}.</span> {linkDocs(show(x.text), m.id)}</li>
                ))}
              </ol>
            );
          case "note":
            return (
              <aside key={i} className={`callout ${calloutKind(b.kind)}`}>
                <strong>{b.kind}</strong>
                {b.text.startsWith("•")
                  ? <ul>{b.text.split("•").map((x) => x.trim()).filter(Boolean).map((x, j) => <li key={j}>{linkDocs(show(x), m.id)}</li>)}</ul>
                  : <p>{linkDocs(show(b.text), m.id)}</p>}
              </aside>
            );
          case "rows":
            return (
              <div key={i} className="tw tm-rows">
                <table>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j}>{r.map((c, k) => <td key={k}>{linkDocs(show(c), m.id)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "setup":
            return (
              <section key={i} className="tm-setup">
                <p className="tm-setup-head">{show(b.heading)}</p>
                {b.columns.map((col, c) => (
                  <div key={c}>
                    {col.map((g, j) => (
                      <div key={j}>
                        {g.title && <h4>{show(g.title)}</h4>}
                        <ul>{g.items.map((x, k) => <li key={k} className={x.startsWith("•") ? "dot" : x.startsWith("\u2003") ? "sub" : undefined}>{linkDocs(show(x.replace(/^•\s*/, "")), m.id)}</li>)}</ul>
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            );
          case "chart":
            return <ChartBlock key={i} m={m} pdf={b.pdf} printed={printed} title={s.title} />;
          case "folded":
            return (
              <details key={i} className="tm-folded">
                <summary>Text of this page</summary>
                <ManualBlocks m={m} s={{ ...s, blocks: b.blocks }} />
              </details>
            );
          case "fig":
            return plated && plateFor(m.id, b.id) ? null : <FigureBlock key={i} m={m} id={b.id} />;
          case "tbl":
            return <TableBlock key={i} m={m} k={b.key} id={b.id} printed={printed} lookup={lookup} plated={plated} />;
        }
      })}
      {lookup && <PartDrawer lookup={lookup} />}
    </div>
  );
  if (!plated) return body;
  return (
    <div className="tm-plated">
      <div className="tm-plates">
        {out.map((b, i) => (b.t === "fig" && plateFor(m.id, b.id) ? <PlateBlock key={i} m={m} id={b.id} /> : null))}
      </div>
      {body}
    </div>
  );
}

function PlateBlock({ m, id }: { m: Manual; id: string }) {
  const f = m.data.figures[id], plate = plateFor(m.id, id)!;
  return (
    <PartsPlate plate={plate} src={`/diagrams/${plate.file}`} title={f?.caption ?? id}
      subtitle={`${m.number} · ${f?.printed_page ?? plate.page ? `page ${f?.printed_page ?? plate.page}` : `PDF page ${f?.page}`}`}>
      <span className="mono">{id} · traced from {credit(m, f?.printed_page ?? null)} · <a href={`/${f?.image}`}>Original scan</a></span>
      {f?.alt && <span>{show(f.alt)}</span>}
    </PartsPlate>
  );
}

function FigureBlock({ m, id }: { m: Manual; id: string }) {
  const f = m.data.figures[id];
  if (!f) return null;
  const procs = proceduresForFigure(m.id, id);
  return (
    <figure className="tm-fig" id={id}>
      <a href={`/${f.image}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/${f.image}`} alt={f.alt ?? `Figure ${id}`} width={f.width} height={f.height} loading="lazy" />
      </a>
      <figcaption>
        <span className="mono">{id}{f.kind ? ` · ${f.kind}` : ""} · {credit(m, f.printed_page)}</span>
        {f.alt && <span>{show(f.alt)}</span>}
        {procs.map((p) => (
          <Link key={p.slug} href={procedurePath(p)} className="tm-open">Open the interactive diagram: {p.title.toLowerCase()}, {p.section.replace(/^\w\. /, "").toLowerCase()}</Link>
        ))}
        {f.callouts.length > 0 && (
          <ul className="tm-key">
            {f.callouts.map((c, j) => (
              <li key={j}><span className="num">{c.n}</span>{c.label ? show(c.label) : "Not named in the text"}</li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}

/** Parts list columns that open the part drawer. */
const LOOKUP_COLS: Record<number, PartField> = { 1: "smr", 2: "nsn", 3: "cage", 4: "pn" };

function TableBlock({ m, k, id, printed, lookup, plated }: { m: Manual; k: string | null; id: string; printed: string | null; lookup: PartLookup | null; plated: boolean }) {
  const t = k ? m.data.tables[k] : undefined;
  if (!t) return null;
  // A table continued over several pages is listed once, at its first page.
  if (t.source_ids[0] !== id) return null;
  const width = Math.max(t.columns.length, ...t.rows.map((r) => r.cells?.length ?? 0));
  // Cross-reference indexes: the figure number links to that figure's parts list.
  const figCol = m.data.layout === "parts" ? t.columns.findIndex((c) => /^figure no$/i.test(c)) : -1;
  const lists = figCol >= 0 ? partsListSections(m) : null;
  // Parts lists: each row carries its item number, so the plate can find it.
  const items = /^item no$/i.test(t.columns[0] ?? "");
  const cell = (c: string, l: number, row: string[]) => {
    const field = items ? LOOKUP_COLS[l] : undefined;
    const key = field && c ? partKey(row) : null;
    const part = key && lookup?.rows[key] ? key : null;
    if (part) return <PartCell part={part} field={field!}>{show(c)}</PartCell>;
    // Beside a plate, the item number is the keyboard's way to pin the row's item.
    if (plated && items && l === 0 && c) return <button type="button" className="part-item" aria-pressed="false" title="Show this item on the plate">{show(c)}</button>;
    const s = l === figCol ? lists?.get(c) : undefined;
    return s ? <Link href={sectionPath(m, s)}>{show(c)}</Link> : linkDocs(show(c), m.id);
  };
  return (
    <figure className="tm-tbl" id={id}>
      {t.title && <strong className="tm-tbl-title">{show(t.title)}</strong>}
      <div className="tw">
        <table>
          {t.columns.some(Boolean) && (
            <thead><tr>{t.columns.map((c, j) => <th key={j} scope="col">{show(c)}</th>)}</tr></thead>
          )}
          <tbody>
            {t.rows.map((r, j) =>
              r.group ? (
                <tr key={j} className="grp"><td colSpan={width}>{show(r.group)}</td></tr>
              ) : (
                <tr key={j} data-item={items && r.cells?.[0] ? r.cells[0] : undefined}>{(r.cells ?? []).map((c, l) => <td key={l}>{cell(c, l, r.cells!)}</td>)}</tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <figcaption className="mono">
        {items && lookup && "Select a stock number, CAGE code, part number or SMR code to look it up. "}
        Transcribed from {credit(m, printed)}. Values as printed; scan errors corrected.
        {t.crops.map((c, j) => <span key={c}> <a href={`/${c}`}>Scan{t.crops.length > 1 ? ` ${j + 1}` : ""}</a></span>)}
      </figcaption>
    </figure>
  );
}
