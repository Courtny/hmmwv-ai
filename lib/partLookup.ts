import { fitsOf, type Fits } from "./usableOn";
import tb9232033513p from "@/data/manuals/tb-9-2320-335-13p-lookup.json";
import tm9281523734p from "@/data/manuals/tm-9-2815-237-34p-lookup.json";
import tm932028024p1 from "@/data/manuals/tm-9-2320-280-24p-1-lookup.json";
import tm932028024p2 from "@/data/manuals/tm-9-2320-280-24p-2-lookup.json";
import type { Manual, ManualTable, Section } from "./manuals";
import { manuals, show } from "./manuals";

/**
 * What the part drawer says about one row of a parts list: the printed identifiers, decoded, with
 * what DLA's public data (PUB LOG) lists for them today. Data from scripts/build_lookup.py.
 * The page keeps the values as printed; everything here is labelled as coming from elsewhere.
 */
type Ref = string[]; // part number, CAGE code, category code (RNCC), variation code (RNVC)
type Item = {
  fsc?: string;
  army?: { aac: string; price: number | null; unit: string; effective: string };
  refs?: Ref[];
  phrases?: string[][];
  cancelled?: string;
};
type Lookup = {
  manual: string;
  published: string;
  items: Record<string, Item>;
  possible: Record<string, string[][]>;
  companies: Record<string, { name: string; city: string; state: string; country: string; status: string }>;
};

const all: Lookup[] = [tm9281523734p as unknown as Lookup, tb9232033513p as unknown as Lookup,
  tm932028024p1 as unknown as Lookup,
  tm932028024p2 as unknown as Lookup,
];

/** The columns that make a table a repair parts list, as captured. */
const PARTS_COLS = ["item no", "smr code", "nsn", "cagec", "part number", "description and usable on codes (uoc)", "qty"];
export const isPartsList = (t: ManualTable) => PARTS_COLS.every((c, i) => t.columns[i]?.toLowerCase() === c);

export type PartField = "smr" | "nsn" | "cage" | "pn";
export type Link = { label: string; href: string };
export type Alternate = { pn: string; maker: string | null };
export type PartInfo = {
  name: string;
  description: string;
  item: string;
  qty: string;
  /** Trucks the printed "usable on" codes name. */
  fits: Fits | null;
  printed: Record<PartField, string>;
  smr: { code: string; meaning: string }[];
  maker: { name: string; place: string; active: boolean } | null;
  /** What DLA says about the printed part number under the printed stock number. */
  pnNote: string | null;
  status: { label: string; text: string; warn: boolean } | null;
  price: { amount: string; effective: string } | null;
  notes: string[];
  replacements: { nsn: string; parts: Alternate[]; price: string | null; links: Link[] }[];
  alternates: Alternate[];
  possible: { nsn: string; note: string; links: Link[] }[];
  links: { nsn: Link[]; pn: Link[] };
};
/** smrFrom: the manual the SMR meanings come from, when the page's own manual has no code tables. */
export type PartLookup = { published: string; smrFrom: string | null; rows: Record<string, PartInfo> };

/** One row's key: every printed cell, because one part can be listed twice with different quantities. */
export const partKey = (cells: string[]) => cells.join("|");

// Acquisition advice codes, DoD 4100.39-M Volume 10, Table 58, in short.
const AAC: Record<string, [string, string, boolean?]> = {
  C: ["Service managed", "Ordered under the service's own supply policy."],
  D: ["Stocked and issued", "Stocked and issued by a Department of Defense materiel manager."],
  H: ["Direct delivery", "Shipped by the vendor under a central contract."],
  J: ["Not stocked", "Bought only after an order is received."],
  V: ["Being phased out", "No further purchases. Issued until existing stock runs out.", true],
  X: ["Semi-active", "Possibly inactive. Kept because stock is still on hand or in use.", true],
  Y: ["Phased out", "No further purchases, and wholesale stock is used up.", true],
  Z: ["Insurance item", "Needed only occasionally. Very small quantities are stocked."],
};

const dashed = (fsc: string, niin: string) => `${fsc}-${niin.slice(0, 2)}-${niin.slice(2, 5)}-${niin.slice(5)}`;
const money = (n: number, unit: string) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per ${unit === "EA" ? "each" : unit === "FT" ? "foot" : `unit (${unit})`}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dlaDate = (s: string) => { const [d, m, y] = s.split("-"); return `${MONTHS.find((x) => x.slice(0, 3).toUpperCase() === m)} ${Number(d)}, ${y}`; };
export const isoDate = (s: string) => { const [y, m, d] = s.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };

const q = encodeURIComponent;
const ebay = (s: string): Link => ({ label: "eBay", href: `https://www.ebay.com/sch/i.html?_nkw=${q(s)}` });
const google = (s: string): Link => ({ label: "Google", href: `https://www.google.com/search?q=${q(s)}` });
/** Search by stock number: sellers write it with and without dashes. */
const nsnLinks = (nsn: string): Link[] => {
  const plain = nsn.replace(/-/g, "");
  const d = dashed(plain.slice(0, 4), plain.slice(4));
  return [ebay(d), google(`"${d}" OR "${plain}"`), { label: "WBParts", href: `https://www.wbparts.com/rfq/${d}.html` }, { label: "HigherGov", href: `https://www.highergov.com/nsn/${plain}/` }];
};

/** First words of a company name, for searches: part numbers alone are often ambiguous. */
const shortName = (name: string) => name.replace(/\s+(DBA|DIV)\b.*$/, "").replace(/[,.]?\s+(LLC|INC|CORP(ORATION)?|CO|LTD)\.?$/, "");
/** Government standards and military drawings are not a seller's name. */
const searchMaker = (cage: string, name: string | undefined) => (!name || ["96906", "19207", "80204", "80205", "81349"].includes(cage) ? "" : shortName(name));

// Table values print "FUEL PUMP,METERING": spaced for reading in the drawer title only.
const partName = (desc: string) => show(desc.split(/\s+UOC:/)[0]).replace(/^\.+/, "").replace(/,(?=\S)/g, ", ");

function smrMeaning(m: Manual, smr: string) {
  const find = (key: string, test: (code: string) => boolean) => m.data.tables[key]?.rows.find((r) => r.cells && test(r.cells[0]))?.cells?.[1];
  const out: PartInfo["smr"] = [];
  const add = (code: string, meaning: string | undefined) => { if (meaning) out.push({ code, meaning: show(meaning) }); };
  const source = smr.slice(0, 2), [use, repair, recover] = smr.slice(2);
  add(source, find("source-codes", (c) => c.startsWith(source) || (c === "XA-" && source === "XA")));
  add(use, find("maintenance-code-3rd-position", (c) => c === use));
  add(repair, find("maintenance-code-4th-position", (c) => c === repair));
  add(recover, find("recoverability-codes", (c) => c === recover));
  return out;
}

function partInfo(m: Manual, data: Lookup, cells: string[]): PartInfo {
  const [item, smr, nsn, cage, pn, desc, qty] = cells;
  const record = nsn ? data.items[nsn.slice(4)] : undefined;
  const co = data.companies[cage];
  const alternate = ([p, c]: Ref): Alternate => { const name = data.companies[c]?.name; return { pn: p, maker: name ? shortName(name) : null }; };
  // Current numbers that identify the item: variation code 2, from a company still active.
  const current = (refs: Ref[] = []) => refs.filter((r) => r[3] === "2" && data.companies[r[1]]?.status === "A").sort((a, b) => a[2].localeCompare(b[2]));

  const mine = record?.refs?.find((r) => r[0] === pn && r[1] === cage);
  const pnNote = !nsn || !record ? null
    : !mine ? "DLA does not list this part number and CAGE code under this stock number. Check both before ordering."
    : mine[3] === "9" ? "DLA lists this part number under this stock number as superseded or inactive."
    : "DLA lists this part number under this stock number.";

  const aac = record?.army ? AAC[record.army.aac] : undefined;
  const status = record?.cancelled ? { label: "Cancelled", text: "DLA's history file lists this stock number as cancelled.", warn: true }
    : aac ? { label: aac[0], text: `${aac[1]} Acquisition code ${record!.army!.aac}.`, warn: !!aac[2] }
    : record?.army ? { label: `Acquisition code ${record.army.aac}`, text: "No plain wording for this code yet.", warn: false }
    : nsn ? { label: "No Army record", text: "DLA's current data has no Army management record for this stock number.", warn: false }
    : null;

  const replacements: PartInfo["replacements"] = [];
  const notes: string[] = [];
  for (const [code, text] of record?.phrases ?? []) {
    const to = [...text.matchAll(/\d{4}-\d{2}-\d{3}-\d{4}/g)].map((x) => x[0]);
    if ((code === "F" || code === "Z") && to.length) {
      for (const n of to) {
        const r = data.items[n.replace(/-/g, "").slice(4)];
        replacements.push({
          nsn: n,
          parts: current(r?.refs).map(alternate),
          price: r?.army?.price != null ? money(r.army.price, r.army.unit) : null,
          links: nsnLinks(n),
        });
      }
    } else notes.push(text.charAt(0) + text.slice(1).toLowerCase());
  }

  const possible = nsn ? [] : (data.possible[`${pn}|${cage}`] ?? []).map(([fsc, niin, , rnvc]) => {
    const full = fsc ? dashed(fsc, niin) : niin;
    return {
      nsn: full,
      note: rnvc === "8" ? "DLA keeps this number there only to identify an item that the stock number replaced."
        : rnvc === "9" ? "DLA lists this number there as superseded or inactive."
        : "DLA lists this part number and CAGE code under this stock number.",
      links: fsc ? nsnLinks(full) : [],
    };
  });

  const search = [pn, searchMaker(cage, co?.name)].filter(Boolean).join(" ");
  return {
    name: partName(desc),
    description: show(desc),
    item, qty,
    fits: fitsOf(data.manual, desc),
    printed: { smr, nsn, cage, pn },
    smr: smrMeaning(m, smr),
    maker: co ? { name: co.name, place: [co.city, co.state, co.country === "UNITED STATES" ? "" : co.country].filter(Boolean).join(", "), active: co.status === "A" } : null,
    pnNote,
    status,
    price: record?.army?.price != null ? { amount: money(record.army.price, record.army.unit), effective: dlaDate(record.army.effective) } : null,
    notes,
    replacements,
    alternates: current(record?.refs).filter((r) => !(r[0] === pn && r[1] === cage)).map(alternate),
    possible,
    links: { nsn: nsn ? nsnLinks(nsn) : [], pn: pn ? [ebay(search), google(`"${pn}" ${searchMaker(cage, co?.name)}`.trim())] : [] },
  };
}

/** The drawer's content for every parts list row on a page; null for pages without a parts list. */
export function partLookupFor(m: Manual, s: Section): PartLookup | null {
  const data = all.find((d) => d.manual === m.id);
  if (!data) return null;
  const tables = s.blocks.flatMap((b) => {
    const t = b.t === "tbl" && b.key ? m.data.tables[b.key] : undefined;
    return t && isPartsList(t) ? [t] : [];
  });
  const codes = m.data.tables["source-codes"] ? m : manuals.find((x) => x.data.tables["source-codes"])!;
  const rows: PartLookup["rows"] = {};
  for (const t of tables)
    for (const r of t.rows) if (r.cells?.length === 7) rows[partKey(r.cells)] = partInfo(codes, data, r.cells);
  return Object.keys(rows).length ? { published: isoDate(data.published), smrFrom: codes === m ? null : codes.number, rows } : null;
}
