import tm9281523734 from "@/data/manuals/tm-9-2815-237-34.json";
import tm9281523734p from "@/data/manuals/tm-9-2815-237-34p.json";
import tb9232033513p from "@/data/manuals/tb-9-2320-335-13p.json";
import tm932038710 from "@/data/manuals/tm-9-2320-387-10.json";
import tm932028010 from "@/data/manuals/tm-9-2320-280-10.json";
import tm932028010hr from "@/data/manuals/tm-9-2320-280-10-hr.json";
import tm932038710hr from "@/data/manuals/tm-9-2320-387-10-hr.json";
import tm93203566bd from "@/data/manuals/tm-9-2320-356-bd.json";
import tm932028024p1 from "@/data/manuals/tm-9-2320-280-24p-1.json";
import tm932028024p2 from "@/data/manuals/tm-9-2320-280-24p-2.json";
import tm932038724_1 from "@/data/manuals/tm-9-2320-387-24-1.json";
import setup932038724_1 from "@/data/manuals/tm-9-2320-387-24-1-setup.json";
import tm932028034 from "@/data/manuals/tm-9-2320-280-34.json";
import setup932028034 from "@/data/manuals/tm-9-2320-280-34-setup.json";
import tm9320280202 from "@/data/manuals/tm-9-2320-280-20-2.json";
import setup9320280202 from "@/data/manuals/tm-9-2320-280-20-2-setup.json";
import setup9281523734 from "@/data/manuals/tm-9-2815-237-34-setup.json";
import setup9281523734p from "@/data/manuals/tm-9-2815-237-34p-setup.json";
import setup232033513p from "@/data/manuals/tb-9-2320-335-13p-setup.json";
import tb430209 from "@/data/manuals/tb-43-0209.json";
import tm430139 from "@/data/manuals/tm-43-0139.json";
import { repairSections, withoutPageFeet } from "./manualRepairs";
import { fixCaption, fixGroup, fixHeading, fixText, fixTitle, spelled, withoutTitleTail } from "./textFixes";
import { withCharts } from "./charts";
import { withoutTableText } from "./tableText";
import { namedImage } from "./imageNames";
import { byDesignation } from "./data";

/**
 * Technical manuals. Content (sections, figures, tables) is generated into
 * data/manuals/<id>.json by scripts/import_manual.py; the details below are read
 * off each manual's cover and title page.
 */
export type Block =
  | { t: "page"; pdf: number; printed: string | null }
  | { t: "h"; level: 2 | 3; text: string }
  | { t: "p"; text: string }
  | { t: "step"; n: string; text: string }
  | { t: "note"; kind: string; text: string }
  | { t: "rows"; rows: string[][] }
  | { t: "fig"; id: string }
  | { t: "tbl"; id: string; key: string | null }
  | ({ t: "setup" } & SetupBox)
  /** A troubleshooting chart page (lib/charts.ts). */
  | { t: "chart"; pdf: number }
  /** Captured text kept below a page scan, folded away. */
  | { t: "folded"; blocks: Block[] };

/** An "INITIAL SETUP" box, column by column (scripts/build_setup.py). */
export type SetupBox = { heading: string; columns: { title: string | null; items: string[] }[][] };

export type Section = {
  slug: string;
  /** para: numbered paragraph (maintenance manuals); wp: work package (parts lists). */
  kind: "front" | "para" | "appendix" | "wp" | "back";
  id: string | null;
  /** Parts lists: the functional group code printed in the contents ("0100"). */
  code?: string | null;
  /** Parts lists with figures instead of work packages: "Figure 38A". */
  label?: string | null;
  chapter: string | null;
  section: string | null;
  title: string;
  pages: number[];
  printed: [string, string] | null;
  blocks: Block[];
};

export type Figure = {
  id: string; kind: string | null; page: number; printed_page: string | null; caption: string | null; alt: string | null;
  callouts: { n: string; label: string | null }[]; width: number; height: number; image: string; thumb: string; needs_review: boolean;
};

export type ManualTable = {
  key: string; title: string | null; columns: string[]; rows: { cells?: string[]; group?: string; page?: number }[];
  pages: number[]; source_ids: string[]; crops: string[]; notes?: string[];
};

type Data = {
  id: string;
  /** "parts": a repair parts list, sectioned by work package. */
  layout?: "paragraphs" | "parts";
  pdf: { file: string; bytes: number; pages: number };
  cover: { image: string; width: number; height: number };
  toc: Record<string, string>;
  sections: Section[];
  figures: Record<string, Figure>;
  tables: Record<string, ManualTable>;
};

export type Manual = {
  id: string;
  number: string;
  otherNumbers: string[];
  title: string;
  subject: string;
  /** What kind of book this is, for summaries: "maintenance manual" or "repair parts list". */
  noun: string;
  equipment: string;
  date: string;
  issuedBy: string;
  supersedes?: string;
  distribution: string;
  summary: string;
  data: Data;
};

const captured: Manual[] = [
  {
    id: "tm-9-2815-237-34",
    number: "TM 9-2815-237-34",
    otherNumbers: ["Air Force TO 38V1-6-2", "Marine Corps TM 2815-34/3 A"],
    title: "Direct Support and General Support Maintenance",
    subject: "6.2L and 6.5L V8 diesel engine",
    noun: "maintenance manual",
    equipment:
      "Engine, diesel: 8 cylinder, naturally aspirated, fuel-injected, water cooled, DDA model 6.2 liter (pre-1990 and post-1990) and 6.5 liter (1995 to 1998, including detuned); engine, diesel: 8 cylinder, turbocharged (1996 to 1998).",
    date: "January 1996",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2815-237-34, 25 June 1985",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Direct and general support maintenance for the Humvee's 6.2L and 6.5L V8 diesel engine: teardown into subassemblies, repair of each subassembly, fuel injection pump calibration, reassembly, run-in and repair standards.",
    data: tm9281523734 as unknown as Data,
  },
  {
    id: "tm-9-2815-237-34p",
    number: "TM 9-2815-237-34P",
    otherNumbers: ["Air Force TO 38V1-6-4", "Marine Corps TM 2815-34P/4D"],
    title: "Direct Support and General Support Maintenance Repair Parts and Special Tools List",
    subject: "6.2L and 6.5L V8 diesel engine",
    noun: "repair parts list",
    equipment:
      "Engine, diesel: 8 cylinder, naturally aspirated, fuel-injected, water cooled, DDA model 6.2 liter (1990) and 6.5 liter (1995 to 2001); the same engine naturally aspirated and detuned, 6.5 liter (1996 to 2001); and turbocharged, 6.5 liter (1996 to 2001).",
    date: "15 July 2004",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2815-237-34P, 30 March 2001",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Repair parts and special tools for the Humvee's 6.2L and 6.5L V8 diesel engine at direct and general support: an illustration plate for each assembly with its parts list (stock number, CAGE code, part number, quantity and the vehicles each part fits), the special tools, and cross-reference indexes by stock number and part number.",
    data: tm9281523734p as unknown as Data,
  },
  {
    id: "tb-9-2320-335-13p",
    number: "TB 9-2320-335-13&P",
    otherNumbers: [],
    title: "Operator and Field Maintenance and Repair Parts and Special Tools List (RPSTL) Instructions",
    subject: "M1151A1, M1152A1 and M1165A1 (serial numbers 300000 and above)",
    noun: "technical bulletin",
    equipment:
      "Truck, utility: expanded capacity, armament carrier, IAP/armor ready, M1151A1 (2320-01-540-2038); truck, utility: expanded capacity, enhanced, IAP/armor ready, M1152A1 (2320-01-540-2007); truck, utility: command and control/general purpose vehicle, IAP/armor ready, M1165A1 (2320-01-540-2017). Serial numbers 300000 and above.",
    date: "30 May 2008",
    issuedBy: "Headquarters, Departments of the Army and Marine Corps",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Advance operator and maintenance instructions and repair parts for the expanded capacity M1151A1, M1152A1 and M1165A1 Humvees, serial numbers 300000 and above. It supplements TM 9-2320-387-10, -24 and -24P with PMCS, lubrication, cooling, brake and steering tests, unit to general support maintenance procedures, the maintenance allocation chart, and a parts list with 46 illustration plates and cross-reference indexes.",
    data: tb9232033513p as unknown as Data,
  },
  {
    id: "tm-9-2320-387-10",
    number: "TM 9-2320-387-10",
    otherNumbers: ["Air Force TO 36A12-1A-3061-1"],
    title: "Operator's Manual",
    subject: "S250 shelter carrier M1113 and up-armored carrier M1114",
    noun: "operator's manual",
    equipment:
      "Truck, utility: S250 shelter carrier, 4x4, M1113 (2320-01-412-0143); truck, utility: up-armored carrier, 4x4, M1114 (2320-01-413-3739).",
    date: "January 2000",
    issuedBy: "Headquarters, Departments of the Army and the Air Force",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Operator instructions for the expanded capacity M1113 and M1114 Humvees: controls and indicators, preventive maintenance checks and services, operation under usual and unusual conditions, lubrication, troubleshooting and operator maintenance, with component, basic issue item, expendable supply, stowage and lubrication appendices.",
    data: tm932038710 as unknown as Data,
  },
  {
    id: "tm-9-2320-387-24-1",
    number: "TM 9-2320-387-24-1",
    otherNumbers: ["Air Force TO 36A12-1A-3052-1"],
    title: "Unit, Direct Support, and General Support Maintenance, Volume 1 of 2",
    subject: "S250 shelter carrier M1113 and up-armored carrier M1114",
    noun: "maintenance manual",
    equipment:
      "Truck, utility: S250 shelter carrier, 4x4, M1113 (2320-01-412-0143); truck, utility: up-armored carrier, 4x4, M1114 (2320-01-413-3739).",
    date: "December 1997, with Change 1 of 31 October 2001",
    issuedBy: "Headquarters, Departments of the Army and the Air Force",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Volume 1 of the unit, direct support and general support maintenance manual for the expanded capacity M1113 and M1114 Humvees: how to use the manual, service and troubleshooting, then maintenance of the engine systems, transmission and transfer case, propeller shafts, axles and suspension, brakes, steering and frame, with foldout functional flow and location of parts diagrams.",
    data: tm932038724_1 as unknown as Data,
  },
  {
    id: "tm-9-2320-280-20-2",
    number: "TM 9-2320-280-20-2",
    otherNumbers: ["Air Force TO 36A12-1A-2092-1-2", "Marine Corps TM 2320-20/7B"],
    title: "Unit Maintenance, Volume 2",
    subject: "M998 series cargo/troop carrier and variants",
    noun: "maintenance manual",
    equipment:
      "Truck, utility: cargo/troop carrier, 1-1/4 ton, 4x4, M998 (2320-01-107-7155) and M998A1 (2320-01-371-9577); with winch, M1038 and M1038A1; heavy variant M1097 series and M1123; TOW carriers M966 series, M1121, M1036, M1045 series and M1046 series; armament carriers M1025, M1026 and M1043 series; and the other M998 series variants listed on the cover.",
    date: "January 1996, with Change 3 of 15 July 2004",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2320-280-20-2, 19 January 1990",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Volume 2 of 3 of unit maintenance for the M998 series Humvee: removal, installation and adjustment procedures for the engine systems (lubrication, fuel, air intake, exhaust, cooling), the electrical system, transmission and transfer case, propeller shafts, axles and suspension, the brake system, wheels and steering, and the frame.",
    data: tm9320280202 as unknown as Data,
  },
  {
    id: "tm-9-2320-280-34",
    number: "TM 9-2320-280-34",
    otherNumbers: ["Air Force TO 36A12-1A-2092-3", "Marine Corps TM 2320-34/9B"],
    title: "Direct Support and General Support Maintenance",
    subject: "M998 series cargo/troop carrier and variants",
    noun: "maintenance manual",
    equipment:
      "Truck, utility: cargo/troop carrier, 1-1/4 ton, 4x4, M998 (2320-01-107-7155) and M998A1 (2320-01-371-9577); with winch, M1038 and M1038A1; heavy variant M1097 series and M1123; TOW carriers M966 series, M1121, M1036, M1045 series and M1046 series; armament carriers M1025, M1026 and M1043 series; and the other M998 series variants listed on the cover.",
    date: "January 1996, with Change 1 of 16 March 2001",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2320-280-34, 20 August 1991",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Direct and general support maintenance for the M998 series Humvee: troubleshooting, then repair and replacement of the engine, fuel, cooling and electrical systems, transmission, transfer case, axles and suspension, brakes, steering, frame and body, the special purpose bodies and winches, and teardown and repair of the transmission, transfer case and differential, with torque limits and an illustrated list of manufactured items.",
    data: tm932028034 as unknown as Data,
  },
  {
    id: "tm-9-2320-280-10",
    number: "TM 9-2320-280-10",
    otherNumbers: ["Air Force TO 36A12-1A-2091-1", "Marine Corps TM 2320-10/6B"],
    title: "Operator's Manual",
    subject: "M998 series cargo/troop carrier and variants",
    noun: "operator's manual",
    equipment:
      "Truck, utility: cargo/troop carrier, 1-1/4 ton, 4x4, M998 (2320-01-107-7155) and M998A1 (2320-01-371-9577); with winch, M1038 and M1038A1; and the other M998 series variants listed on the cover.",
    date: "January 1996",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2320-280-10, 18 June 1991",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Operator instructions for the M998 series Humvee and its variants: controls and indicators, preventive maintenance checks and services, operation under usual and unusual conditions, lubrication, troubleshooting and operator maintenance, with component, basic issue item, expendable supply, stowage, loading plan and lubrication appendices.",
    data: tm932028010 as unknown as Data,
  },
  {
    id: "tm-9-2320-280-10-hr",
    number: "TM 9-2320-280-10-HR",
    otherNumbers: ["Air Force TO 36A12-1A-2091-3"],
    title: "Hand Receipt Covering Contents of Components of End Item (COEI), Basic Issue Items (BII), and Additional Authorization List (AAL)",
    subject: "M998 series cargo/troop carrier and variants",
    noun: "hand receipt",
    equipment:
      "Truck, utility: cargo/troop carrier, 1-1/4 ton, 4x4, M998 (2320-01-107-7155) and M998A1 (2320-01-371-9577); with winch, M1038 and M1038A1; and the other M998 series variants listed on the cover.",
    date: "May 1999",
    issuedBy: "Headquarters, Departments of the Army and the Air Force",
    supersedes: "TM 9-2320-280-10-HR, 31 January 1996",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "The hand receipt that goes with the M998 series operator's manual: the components of end item, basic issue items and additional authorization list, with stock numbers, quantities and the vehicles each item is used on.",
    data: tm932028010hr as unknown as Data,
  },
  {
    id: "tm-9-2320-387-10-hr",
    number: "TM 9-2320-387-10-HR",
    otherNumbers: ["Air Force TO 36A12-1A-3061-2"],
    title: "Hand Receipt Covering Contents of Components of End Item (COEI), Basic Issue Items (BII), and Additional Authorization List (AAL)",
    subject: "S250 shelter carrier M1113 and up-armored carrier M1114",
    noun: "hand receipt",
    equipment:
      "Truck, utility: S250 shelter carrier, 4x4, M1113 (2320-01-412-0143); truck, utility: up-armored carrier, 4x4, M1114 (2320-01-413-3739).",
    date: "October 2001",
    issuedBy: "Headquarters, Departments of the Army and the Air Force",
    supersedes: "TM 9-2320-387-10-HR, 17 October 1997",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "The hand receipt that goes with the M1113 and M1114 operator's manual: the components of end item, basic issue items and additional authorization list, with stock numbers and quantities.",
    data: tm932038710hr as unknown as Data,
  },
  {
    id: "tm-9-2320-356-bd",
    number: "TM 9-2320-356-BD",
    otherNumbers: [],
    title: "Operator's, Organizational, Direct Support and General Support Maintenance: Battlefield Damage Assessment and Repair",
    subject: "Tactical wheeled vehicles, including the M998 series Humvee",
    noun: "technical manual",
    equipment:
      "Tactical wheeled vehicles: truck, utility, 1/4-ton, 4x4, M151 series and M718 series; truck, utility, 5/4-ton, 4x4, M966, M996, M997, M998, M1025, M1026, M1035, M1036, M1037, M1038, M1043, M1044, M1045, M1046 and S250.",
    date: "18 December 1987",
    issuedBy: "Headquarters, Department of the Army",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "How to assess and repair combat damage to tactical wheeled vehicles: assessment flow charts by system (engine, fuel, cooling, electrical, transmission, axles, brakes, steering, frame, wrecker and crane, communications), self-recovery, expedient repairs, special and fabricated tools, alternate sources of supply and POL substitutes.",
    data: tm93203566bd as unknown as Data,
  },
  {
    id: "tm-9-2320-280-24p-1",
    number: "TM 9-2320-280-24P-1",
    otherNumbers: ["Air Force TO 36A12-1A-3044-1", "Marine Corps TM 2320-24P/8B"],
    title: "Unit, Direct Support and General Support Maintenance Repair Parts and Special Tools List (Volume 1 of 2)",
    subject: "Humvee cargo, troop, TOW, armament, shelter and ambulance carriers",
    noun: "repair parts list",
    equipment:
      "Truck, utility: cargo/troop carrier M998 and M998A1; M1038 series; heavy variant M1097 series and M1123; TOW carriers M966 series, M1121, M1045 series and M1046 series; armament carriers M1025, M1026, M1043 and M1044 series; S250 shelter carriers M1037 and M1042; ambulances M996, M996A1, M997 series and M1035 series.",
    date: "March 2001",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2320-280-24P-1, 31 January 1996",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Volume 1 of the Humvee unit, direct support and general support parts list: figures 1 to 326, from the engine through the body and soft top. Each figure has its parts plate and a parts list giving item, SMR code, NSN, CAGEC, part number, description with usable on codes, and quantity.",
    data: tm932028024p1 as unknown as Data,
  },
  {
    id: "tm-9-2320-280-24p-2",
    number: "TM 9-2320-280-24P-2",
    otherNumbers: ["Air Force TO 36A12-1A-3044-2", "Marine Corps TM 2320-24P/8B"],
    title: "Unit, Direct Support and General Support Maintenance Repair Parts and Special Tools List (Volume 2 of 2)",
    subject: "Humvee cargo, troop, TOW, armament, shelter and ambulance carriers",
    noun: "repair parts list",
    equipment:
      "Truck, utility: cargo/troop carrier M998 and M998A1; M1038 series; heavy variant M1097 series and M1123; TOW carriers M966 series, M1121, M1045 series and M1046 series; armament carriers M1025, M1026, M1043 and M1044 series; S250 shelter carriers M1037 and M1042; ambulances M996, M996A1, M997 series and M1035 series.",
    date: "March 2001",
    issuedBy: "Headquarters, Departments of the Army, the Air Force, and Marine Corps",
    supersedes: "TM 9-2320-280-24P-2, 31 January 1996",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Volume 2 of the Humvee unit, direct support and general support parts list: figures 329 to 512, special tools and kits, plus the national stock number and part number cross reference indexes. Each figure has its parts plate and a parts list giving item, SMR code, NSN, CAGEC, part number, description with usable on codes, and quantity.",
    data: tm932028024p2 as unknown as Data,
  },
  {
    id: "tb-43-0209",
    number: "TB 43-0209",
    otherNumbers: [],
    title: "Color, Marking, and Camouflage Painting of Military Vehicles, Construction Equipment, and Materials Handling Equipment",
    subject: "Humvee colors, markings and camouflage patterns",
    noun: "technical bulletin",
    equipment:
      "Army tactical and combat vehicles, construction equipment and materials handling equipment. This excerpt keeps the Humvee camouflage pattern drawings: ambulances M996 and M997; armament carriers M1025, M1026, M1044, M1045 and M1046; cargo/troop carriers M1035 and M1038; S250 shelter carriers M1037 and M1042.",
    date: "31 October 1990",
    issuedBy: "Headquarters, Department of the Army",
    supersedes: "TB 43-0209, 29 October 1976",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Reprint with Change 1 (7 May 1991). Colors, identification and safety markings, and three-color camouflage pattern painting for Army vehicles, cut to what applies to the Humvee: marking locations and styles, ambulance and military police markings, CARC safety, pattern painting procedure, the Humvee pattern drawings (zones 1 black, 2 green, 3 brown), the color table by equipment, and the CARC and primer NSN tables. Pattern drawings for other vehicles are left out.",
    data: tb430209 as unknown as Data,
  },
  {
    id: "tm-43-0139",
    number: "TM 43-0139",
    otherNumbers: [],
    title: "Painting Instructions for Army Materiel",
    subject: "Painting, CARC and camouflage pattern painting",
    noun: "technical manual",
    equipment: "All Army materiel except aircraft: tactical and combat vehicles, weapons, support equipment and their components.",
    date: "27 July 1988",
    issuedBy: "Headquarters, Department of the Army",
    supersedes: "TM 43-0139, 1 August 1986",
    distribution: "Approved for public release; distribution is unlimited.",
    summary:
      "Reprint with Changes 1 to 3 (the last dated 29 February 1996). The Army's painting manual, cited by the Humvee maintenance manuals for CARC touchup: paint safety, finish systems and materials (primers, CARC topcoats, enamels, lacquers, thinners), surface preparation, film thickness, camouflage pattern painting and its inspection, spray, brush, roller and dip application, paint failures, markings, colors by equipment, and the CARC paint planning matrix.",
    data: tm430139 as unknown as Data,
  },
];

const setupBoxes: Record<string, Record<string, SetupBox>> = {
  "tm-9-2815-237-34": setup9281523734,
  "tm-9-2815-237-34p": setup9281523734p,
  "tb-9-2320-335-13p": setup232033513p,
  "tm-9-2320-387-24-1": setup932038724_1,
  "tm-9-2320-280-34": setup932028034,
  "tm-9-2320-280-20-2": setup9320280202,
};

/** Scan errors and printed slips put right, block by block (lib/textFixes.ts). Emptied blocks go. */
function fixBlocks(blocks: Block[], manual: string): Block[] {
  let page = 0;
  const fix = (x: string) => fixText(x, manual, page);
  return blocks.flatMap((b): Block[] => {
    switch (b.t) {
      case "page": page = b.pdf; return [b];
      case "h": case "p": { const text = fix(b.text); return text ? [{ ...b, text }] : []; }
      case "step": return [{ ...b, text: fix(b.text) }];
      case "note": return [{ ...b, kind: fix(b.kind), text: fix(b.text) }];
      case "rows": {
        const rows = b.rows.map((r) => r.map(fix)).filter((r) => r.some(Boolean));
        return rows.length ? [{ ...b, rows }] : [];
      }
      case "setup":
        return [{ ...b, columns: b.columns.map((c) => c.map((g) => ({ title: g.title && fix(g.title), items: g.items.map((x) => x.replace(/^([\s•]*)(.*)$/s, (_, lead: string, rest: string) => lead + fix(rest))) }))) }];
      default: return [b];
    }
  });
}

/** The manuals as the site shows them: captured text with its display repairs applied. */
export const manuals: Manual[] = captured.map((m) => {
  const tables = Object.fromEntries(Object.entries(m.data.tables).map(([key, t]) => {
    const fix = (x: string, page?: number) => fixText(x, m.id, page ?? t.pages[0]);
    return [key, {
      ...t, crops: t.crops.map((c) => namedImage(c, m.number, t.title ?? "table")),
      title: t.title && fixCaption(t.title, m.id),
      columns: t.columns.map((c) => fix(c)),
      rows: t.rows.map((r) => ({ ...r, ...(r.cells && { cells: r.cells.map((c) => fix(c, r.page)) }), ...(r.group && { group: fix(r.group, r.page) }) })),
    }];
  }));
  return {
  ...m,
  data: {
    ...m.data,
    toc: Object.fromEntries(Object.entries(m.data.toc).map(([k, t]) => [k, fixHeading(t)])),
    sections: withCharts(repairSections(m.data.sections, m.data.figures, setupBoxes[m.id] ?? {}).map((s) => {
      // "117-19" is 7-19 with a stray rule in front, the second page of that paragraph.
      const title = fixTitle(s.title, m.id, s.id), id = s.id === "117-19" ? "7-19" : s.id;
      const blocks = withoutTableText(withoutPageFeet(fixBlocks(s.blocks, m.id)), tables, m.data.figures);
      const first = blocks.findIndex((b) => b.t === "p");
      const head = blocks[first];
      if (head?.t === "p" && first <= 2) {
        const text = withoutTitleTail(head.text, s.title, title);
        if (text !== head.text) blocks.splice(first, 1, ...(text ? [{ ...head, text }] : []));
      }
      return { ...s, id, title, blocks, section: s.section && fixGroup(s.section, m.id), chapter: s.chapter && (s.kind === "wp" ? fixGroup(s.chapter, m.id) : s.chapter) };
    }), m.id),
    // Image paths carry what they show, for image search (lib/imageNames.ts). They are built from
    // the words as captured, so a spelling fix does not move an image.
    cover: { ...m.data.cover, image: namedImage(m.data.cover.image, m.number, m.subject, m.noun) },
    figures: Object.fromEntries(Object.entries(m.data.figures).map(([id, f]) => {
      const words = f.alt || f.caption;
      return [id, {
        ...f, image: namedImage(f.image, m.number, words), thumb: namedImage(f.thumb, m.number, words),
        caption: f.caption && fixCaption(f.caption, m.id), alt: f.alt && fixCaption(f.alt, m.id),
        callouts: f.callouts.map((c) => ({ ...c, label: c.label && spelled(c.label) })),
      }];
    })),
    tables,
  },
  };
});

export const manualById = (id: string) => manuals.find((m) => m.id === id);

/* ---------- Which variants each manual covers ---------- */

const M998 = ["M966", "M996", "M997", "M998", "M1025", "M1026", "M1035", "M1036", "M1037", "M1038", "M1042", "M1043", "M1044", "M1045", "M1046"];
const HHV_A1 = ["M1097", "M1097A1", "M966A1", "M996A1", "M997A1", "M998A1", "M1025A1", "M1026A1", "M1035A1", "M1038A1", "M1043A1", "M1044A1", "M1045A1", "M1046A1"];
const A2 = ["M997A2", "M1025A2", "M1035A2", "M1043A2", "M1045A2", "M1097A2", "M1121", "M1123"];
const M280 = [...M998, ...HHV_A1, ...A2];
const M280P = M280.filter((d) => d !== "M1036");
const ECV = ["M1113", "M1114"];

/**
 * Designations each manual covers, read off its cover and its own model lists (para. 1-1, the
 * equipment tables, the parts lists' "usable on" codes). Hand-written; a misspelled one fails the build.
 * TB 9-2320-335-13&P also covers the M1165A1, which Table 1 does not list.
 * TM 9-2815-237-34 names only the engines, so it takes the vehicles its parts list (-34P) names.
 */
const COVERS: Record<string, string[]> = {
  "tm-9-2320-280-10": M280,
  "tm-9-2320-280-10-hr": M280,
  "tm-9-2320-280-34": M280,
  "tm-9-2320-280-20-2": M280,
  "tm-9-2320-280-24p-1": M280P,
  "tm-9-2320-280-24p-2": M280P,
  "tm-9-2320-356-bd": M998.filter((d) => d !== "M1042"),
  "tm-9-2320-387-10": ECV,
  "tm-9-2320-387-10-hr": ECV,
  "tm-9-2320-387-24-1": ECV,
  "tb-9-2320-335-13p": ["M1151A1", "M1152A1"],
  "tm-9-2815-237-34p": [...M280P, ...ECV],
  "tm-9-2815-237-34": [...M280P, ...ECV],
  // Pattern drawings in the excerpt (figures 38 to 42).
  "tb-43-0209": ["M996", "M997", "M1025", "M1026", "M1035", "M1037", "M1038", "M1042", "M1044", "M1045", "M1046"],
  // Painting instructions for all Army materiel; the Humvee manuals cite it for CARC touchup.
  "tm-43-0139": [...M280, ...ECV, "M1151A1", "M1152A1"],
};
for (const ds of Object.values(COVERS)) ds.forEach(byDesignation);
for (const id of Object.keys(COVERS)) if (!manualById(id)) throw new Error(`COVERS: no manual "${id}"`);

export const coversOf = (m: Manual) => COVERS[m.id] ?? [];

/** What a manual is for a reader of a variant page, in the order the page lists them. */
export const MANUAL_ROLES = ["Operator", "Maintenance", "Parts", "Engine", "Painting", "Battle damage", "Hand receipt"] as const;
export const roleOf = (m: Manual): (typeof MANUAL_ROLES)[number] =>
  m.id.startsWith("tm-9-2815") ? "Engine"
    : /^t[bm]-43-/.test(m.id) ? "Painting"
    : m.noun === "hand receipt" ? "Hand receipt"
    : m.id.endsWith("-bd") ? "Battle damage"
    : m.noun === "operator's manual" ? "Operator"
    : m.noun === "repair parts list" ? "Parts"
    : "Maintenance";

/** Manuals on the site that cover a designation, grouped by role. */
export const manualsFor = (designation: string) =>
  MANUAL_ROLES.map((role) => [role, manuals.filter((m) => roleOf(m) === role && coversOf(m).includes(designation))] as const)
    .filter(([, ms]) => ms.length);
export const sectionBySlug = (m: Manual, slug: string) => m.data.sections.find((s) => s.slug === slug);

export const manualPath = (m: Manual | string) => `/manuals/${typeof m === "string" ? m : m.id}/`;
export const sectionPath = (m: Manual, s: Section) => `${manualPath(m)}${s.slug}/`;
export const pdfUrl = (m: Manual, pdfPage?: number) => `/${m.data.pdf.file}${pdfPage ? `#page=${pdfPage}` : ""}`;
export const pdfName = (m: Manual) => m.data.pdf.file.split("/").pop()!;

/** "Para. 2-40", "WP 0002", "Appendix B", "Front matter" */
export const sectionLabel = (s: Section) =>
  s.kind === "para" ? (/^[IVX]+$/.test(s.id ?? "") ? `Section ${s.id}` : `para. ${s.id}`) : s.kind === "wp" ? (s.label ?? `WP ${s.id}`) : s.kind === "appendix" ? `Appendix ${s.id}` : s.kind === "back" ? "Back matter" : "Front matter";

/** Where a section sits: "Chapter 2. Maintenance instructions" or, in a parts list, "Group 01. Engine". */
export const sectionPlace = (m: Manual, s: Section) => (s.kind === "wp" ? s.chapter : s.chapter ? chapterTitle(m, s.chapter) : null);

/** "pages 2-3 to 2-9" from the printed folios; PDF page numbers when no folio was read. */
export const pageRange = (s: Section) => {
  const [a, b] = s.printed ?? [];
  if (a && b) return a === b ? `page ${a}` : `pages ${a} to ${b}`;
  const first = s.pages[0], last = s.pages[s.pages.length - 1];
  return first === last ? `PDF page ${first}` : `PDF pages ${first} to ${last}`;
};

/** Credit printed beside every figure, table and cover image. */
export const credit = (m: Manual, printedPage: string | null) => `US Army technical manual ${m.number}${printedPage ? `, page ${printedPage}` : ""}`;

/** Display repairs only (the data keeps the text as captured): no em dashes in site copy. */
export const show = (s: string) => s.replace(/\s*—\s*/g, " - ");

export const chapterTitle = (m: Manual, chapter: string) => {
  const t = m.data.toc[`CHAPTER ${chapter}`];
  return t ? `Chapter ${chapter}. ${t.charAt(0) + t.slice(1).toLowerCase()}` : `Chapter ${chapter}`;
};

/** Table of contents: front matter, chapters with their sections, then appendices. */
export function contents(m: Manual) {
  const out: { heading: string; groups: { heading: string | null; sections: Section[] }[] }[] = [];
  for (const s of m.data.sections) {
    const heading =
      s.kind === "front" ? "Front matter" : s.kind === "appendix" ? "Appendices" : s.kind === "back" ? (m.data.layout === "parts" ? "Forms and back matter" : "Index and back matter")
        : s.kind === "wp" ? (s.chapter ?? "Work packages") : chapterTitle(m, s.chapter ?? "?");
    let ch = out[out.length - 1];
    if (!ch || ch.heading !== heading) out.push((ch = { heading, groups: [] }));
    let g = ch.groups[ch.groups.length - 1];
    if (!g || g.heading !== s.section) ch.groups.push((g = { heading: s.section, sections: [] }));
    g.sections.push(s);
  }
  return out;
}

export const neighbours = (m: Manual, s: Section) => {
  const i = m.data.sections.indexOf(s);
  return { prev: m.data.sections[i - 1] ?? null, next: m.data.sections[i + 1] ?? null };
};

/**
 * Parts lists: the section holding each figure's parts list, keyed as the cross-reference
 * indexes print it ("1", "36", "BULK", "KITS").
 */
export function partsListSections(m: Manual) {
  const out = new Map<string, Section>();
  for (const s of m.data.sections)
    for (const b of s.blocks) {
      if (b.t !== "tbl" || !b.key) continue;
      const k = b.key.match(/^fig-(\d+[A-Z]?)-parts$/)?.[1] ?? { "bulk-parts": "BULK", "kits-parts": "KITS" }[b.key];
      if (k && !out.has(k)) out.set(k, s);
    }
  return out;
}

export const figuresIn = (m: Manual, s: Section) =>
  s.blocks.flatMap((b) => (b.t === "fig" && m.data.figures[b.id] ? [m.data.figures[b.id]] : []));

export const firstText = (s: Section) => s.blocks.find((b): b is { t: "p"; text: string } | { t: "step"; n: string; text: string } => b.t === "p" || b.t === "step")?.text ?? "";

export const fileSize = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

/** Lettered subsections ("a. Disassembly") in order, without repeats. */
export const subsections = (s: Section) => {
  const seen = new Set<string>();
  return s.blocks.flatMap((b) => {
    if (b.t !== "h" || b.level !== 3) return [];
    const t = b.text.replace(/\s*\(Cont.?d\)$/i, "").trim();
    const key = t.toLowerCase();
    return seen.has(key) ? [] : (seen.add(key), [t]);
  });
};

const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** First sentence of real prose: skips task headers and setup tables. */
const firstProse = (s: Section) =>
  s.blocks.find(
    (b): b is { t: "p"; text: string } =>
      b.t === "p" && b.text.length > 60 && /[a-z]\.$/.test(b.text) && !/^(This task covers|INITIAL SETUP)/i.test(b.text) && !/Item \d|Appendix [A-F],/.test(b.text),
  )?.text ?? "";

/**
 * Answer-first summary of a section: what it is, what it covers, where it is printed.
 * Used for the meta description, the lede and the article description.
 */
export function sectionSummary(m: Manual, s: Section, procedures = 0) {
  const figs = figuresIn(m, s).length;
  const name = s.kind === "appendix" ? s.title.replace(/^Appendix \w\. /, "") : s.title;
  const where =
    s.kind === "para" ? `${/^[IVX]+$/.test(s.id ?? "") ? "section" : "paragraph"} ${s.id} of ${m.number}` : s.kind === "wp" ? `${s.label ? s.label.toLowerCase() : `work package ${s.id}`} of ${m.number}` : s.kind === "appendix" ? `appendix ${s.id} of ${m.number}` : `the ${sectionLabel(s).toLowerCase()} of ${m.number}`;
  const subs = subsections(s).filter((x) => x.length < 40).slice(0, 6).map((x) => x.replace(/^\w\.\s+/, "").replace(/\.$/, "").toLowerCase());
  const extras = [figs && `${figs} figure${figs === 1 ? "" : "s"}`, procedures && `${procedures} interactive procedure${procedures === 1 ? "" : "s"}`].filter(Boolean) as string[];
  const lead =
    `${name} is ${where}, the ${m.subject} ${m.noun}. ` +
    `It ${subs.length ? `covers ${listOf(subs)} on` : "is printed on"} ${pageRange(s)}${extras.length ? `, with ${listOf(extras)}` : ""}.`;
  const prose = firstProse(s);
  return { lead, prose: prose ? show(prose) : "" };
}
