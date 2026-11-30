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
};
