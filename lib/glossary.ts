/**
 * Hand-written reference entries for subjects that come up across the site: makers, armor, programs.
 * An entry belongs to no single page. Any chapter text can open one with [[id|words]].
 */
export const entryPath = (id: string) => `/glossary/${id}/`;

/** [[id|words]] in chapter text opens entry `id`. */
export const TERM = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;

/** Entry ids named in these chapters, once each. */
export const termsIn = (chapters: Chapter[]) =>
  Array.from(new Set(chapters.flatMap((c) => c.paragraphs).flatMap((p) => Array.from(p.matchAll(TERM), (m) => m[1]))));

export type Chapter = { title: string; paragraphs: string[]; list?: string[] };

export type Entry = {
  category: string;
  title: string;
  intro: string;
  chapters: Chapter[];
  /** Photo IDs from content.json; captions and credits come with them. */
  photos?: string[];
  /** Designations of variants the entry covers; each is linked from the entry page. */
  variants?: string[];
  sources: { label: string; url: string }[];
};

export const glossary: Record<string, Entry> = {
  "ogara-hess": {
    category: "Armor",
    title: "O'Gara-Hess armor",
    intro: "O'Gara-Hess & Eisenhardt, an armoring company in Fairfield, Ohio, protected Humvees both as new production trucks and through work on M1097s bound for Bosnia. The company's history traces its presidential limousine work back to Truman in the 1940s.",
    chapters: [
      {
        title: "M1109: the first step",
        paragraphs: [
          "Developed as the XM1109, the M1109 was an up-armored armament carrier on the heavy chassis, with supplemental armor from O'Gara-Hess. About 160 were built before the Expanded Capacity Vehicle took over, and examples served with US forces in Bosnia.",
        ],
      },
      {
        title: "M1097 armor, 1996",
        paragraphs: [
          "On July 3, 1996, the Department of Defense announced a $6,948,101 modification to a firm fixed-price contract for armoring 180 M1097s for Bosnia. Work was split between Fairfield (96 percent) and Germersheim, Germany (4 percent).",
        ],
      },
      {
        title: "M1114: built for armor",
        paragraphs: [
          "AM General supplied the basic vehicle and O'Gara-Hess the armor, a welded mix of aluminum, composite and steel. Trials began in September 1995, and the first production M1114 was available in January 1996. Its quoted protection:",
        ],
        list: [
          "7.62mm ammunition from ranges up to 100 yards",
          "Fragments from 155mm artillery",
          "A 12lb mine blast under the front",
          "A 4lb mine blast under the rear",
        ],
      },
    ],
    photos: ["p111-img01"],
    variants: ["M1097", "M1109", "M1114"],
    sources: [
      { label: "GlobalSecurity: M1097 Heavy HMMWV", url: "https://www.globalsecurity.org/military/systems/ground/m1097.htm" },
      { label: "Army Guide: M1097 Heavy HMMWV", url: "http://www.army-guide.com/eng/product2778.html" },
      { label: "Military Factory: M1114", url: "https://www.militaryfactory.com/armor/detail.php?armor_id=115" },
      { label: "WarWheels: M1109", url: "https://warwheels.net/HummerM1109_uparmoredndex.html" },
      { label: "O'Gara: company history", url: "https://www.ogaratraining.com/company/our-history/" },
    ],
  },
  carc: {
    category: "Paint",
    title: "CARC paint and colors over time",
    intro: "Humvees have always been finished in Chemical Agent Resistant Coating (CARC), a polyurethane topcoat over an epoxy primer that does not soak up liquid chemical agents and survives decontamination. The specifications, paint types and colors behind it have changed several times since the first trucks were painted. This entry lists them in order, with the publication or source for each.",
    chapters: [
      {
        title: "Origins, 1974 to 1984",
        paragraphs: [
          "Army laboratories and the Tank-automotive command began standardizing a chemical agent resistant coating system in 1974. One coatings maker dates the first approval of the system, issued by the Mobility Equipment Research and Development Command at Fort Belvoir, to 1982. A single-component, moisture-cured version followed in early 1983.",
          "Each became a military specification. A 1987 Army guide lists them with these dates:",
        ],
        list: [
          "MIL-C-46168, 28 March 1984: two-component aliphatic polyurethane CARC topcoat",
          "MIL-C-53039, 16 April 1984: single-component aliphatic polyurethane CARC topcoat, expected to be fully in the supply system by 1987",
        ],
      },
      {
        title: "The colors",
        paragraphs: [
          "The camouflage colors take their names from NATO meetings: Green 383 from a group that met in March 1983, and Tan 686 from one that met in June 1986. Each has a FED-STD-595 color number, which is how paint is ordered. These are the numbers printed in TM 43-0139 and TB 43-0209:",
        ],
        list: [
          "Green 383: 34094",
          "Brown 383: 30051",
          "Black: 37030",
          "Tan 686: 33446",
          "Sand: 33303",
        ],
      },
      {
        title: "The rules in the manuals, 1988 to 1996",
        paragraphs: [
          "TM 43-0139 (27 July 1988, with Changes 1 to 3 to 1996) requires CARC on all combat, combat support and combat service support equipment. It names three CARC paints: MIL-C-46168 (Types II and IV, both lead and chromate free) for exteriors, MIL-C-53039 wherever MIL-C-46168 may be used, and MIL-C-22750 epoxy for interiors only. Topcoats go over an epoxy primer to MIL-P-53022, MIL-P-53030 or MIL-P-23377. Only direct support, general support and depot shops with proper paint booths may repaint a whole vehicle; unit level is limited to touch-up.",
          "TB 43-0209 (31 October 1990, with Change 1 in 1991) gives the Humvee camouflage pattern drawings. The base color is green, with black and brown patches over it, in roughly 44, 41 and 15 percent of the surface. The same pattern turns into a desert scheme by painting tan in place of the green. Markings go on in lusterless black 37030 or Green 383.",
        ],
      },
      {
        title: "Water-based CARC and new numbers, 2002 to 2005",
        paragraphs: [
          "To cut solvent emissions, the Army Research Laboratory introduced MIL-DTL-64159 in 2002: a water-dispersible CARC topcoat. Type I uses silica to flatten the finish; Type II uses polymeric beads, which resist marring and weathering better.",
          "MIL-C-46168 was cancelled by a notice dated 15 August 2005, which names MIL-DTL-53039B and MIL-DTL-64159 for future purchases. Late in 2005 the single-component specification became MIL-DTL-53039 and gained a lower-solvent Type II.",
        ],
      },
      {
        title: "Color standard, 2017",
        paragraphs: [
          "FED-STD-595 was cancelled in February 2017 and replaced by SAE AMS-STD-595, which kept the same color numbers. Older drawings and manuals still cite FED-STD-595; the numbers above apply to both.",
        ],
      },
      {
        title: "Tan and back to green",
        paragraphs: [
          "Through the wars in Iraq and Afghanistan most Army vehicles, Humvees included, were repainted desert tan. In September 2015 US Army Europe began repainting vehicles stored in Germany in woodland green. In 2021 Fort Stewart was repainting tan Humvees in woodland camouflage for units bound for Europe, and in 2022 the 13th Expeditionary Sustainment Command at Fort Hood repainted its vehicles from tan to green for the first time since 2009.",
          "Specification revision letters keep changing. Before ordering paint, check the current revision of MIL-DTL-53039, MIL-DTL-64159 and the primer specifications in the Department of Defense ASSIST database.",
        ],
      },
    ],
    variants: ["M996", "M997", "M1025", "M1026", "M1035", "M1037", "M1038", "M1042", "M1044", "M1045", "M1046"],
    sources: [
      { label: "PCI: Modern CARCs for military protection (2007)", url: "https://pcimag.com/articles/95385-modern-carcs-for-military-protection" },
      { label: "PCI: Greening the CARC system (2008)", url: "https://www.pcimag.com/articles/95780-greening-the-carc-system" },
      { label: "EverySpec: MIL-C-46168D cancellation notice", url: "https://everyspec.com/MIL-SPECS/MIL-SPECS-MIL-C/MIL-C-46168D_NOTICE-1_38285/" },
      { label: "GulfLINK: Army technical guide on CARC specifications (1987)", url: "https://gulflink.health.mil/declassdocs/army/19960116/011696_103_6_087.html" },
      { label: "Wikipedia: Federal Standard 595", url: "https://en.wikipedia.org/wiki/Federal_Standard_595" },
      { label: "Stars and Stripes: Tanks change their spots (2015)", url: "https://stripes.com/theaters/europe/tanks-change-their-spots-as-usareur-renews-focus-on-europe-1.365620" },
      { label: "Army.mil: Army vehicles get camo'd up (2021)", url: "https://www.army.mil/article/245376/army_vehicles_get_camod_up_at_the_paint_booth" },
      { label: "DVIDS: 13 ESC paints vehicles (2022)", url: "https://www.dvidshub.net/news/420826/13-esc-paints-vehicles-signals-end-desert-era" },
      { label: "ASSIST specification database", url: "https://quicksearch.dla.mil/" },
    ],
  },
};
