/**
 * Hand-written background for variant pages, keyed by designation. Not generated from /data.
 * Figures match Tables 1, 4, 8 and 9 where those cover them; anything else comes from the listed sources.
 * Comparison values are not typed here: the page reads them from the tables.
 */
import type { Chapter } from "./glossary";

export type About = {
  intro: string;
  /** Paragraph text can open a glossary entry in a drawer with [[id|words]] (ids in lib/glossary.ts). */
  chapters: Chapter[];
  /** Designations shown side by side, in order. */
  compare?: string[];
  /** Photo IDs from content.json; captions and credits come with them. */
  field?: { title: string; note: string; photos: string[] };
  family?: { designation: string; note: string }[];
  sources: { label: string; url: string }[];
};

export const about: Record<string, About> = {
  M1097A1: {
    intro: "The M1097A1 is the A1 form of the Heavy HMMWV Variant (HHV): a 2.25 ton truck built to haul troops, cargo and shelters, and to pull as a prime mover, where the original M998 family was rated around 1.25 tons.",
    chapters: [
      {
        title: "The heavy Humvee",
        paragraphs: [
          "The M1097 arrived in 1992, late in the life of the first-generation trucks, as the first attempt at a higher payload. It took a reinforced frame and crossmembers, heavy-duty rear springs and shock absorbers, reinforced control arms, heavier tires and rims, and revised transfer case and differential gearing. It was built primarily as an artillery prime mover, intended to replace the M1069.",
          "Gross vehicle weight rose to 10,000lb from the M998's 7,700lb, for only 400lb of extra kerb weight. Quoted payload is 4,400lb against 2,500lb for the M998 cargo carrier, and the maximum towed load went from 3,400lb to 4,200lb.",
        ],
      },
      {
        title: "A heavy truck that reshaped the light ones",
        paragraphs: [
          "The upgrades did not stay on the heavy truck. The A1 production standard was developed largely from the M1097, and the M998A1 series is listed as based on the M1097 and M1097A1 chassis. The M1097A1 also took over the shelter carrier role from the M1037 and the winch-equipped M1042.",
          "Changes introduced with the A1 series include:",
        ],
        list: [
          "Front seats with added padding",
          "Modified rifle mounts",
          "A metal cooling grille insert in the engine cover",
          "A new 2.72:1 transfer case with improved lubrication, and a redesigned front axle with a 2.73:1 differential",
          "Variable-rate rear springs and strengthened propeller shafts",
          "Improved brake pads, master cylinder and parking brake lever",
          "Better seals on the steering and suspension ball joints",
          "A solid-state glow plug controller and a redesigned electrical slave receptacle",
        ],
      },
      {
        title: "On the job",
        paragraphs: [
          "As a troop carrier it seats a crew of two with eight passengers. As a shelter carrier it supplies the equipment behind the cab through a 200 ampere umbilical power cable. A self-recovery winch, able to recover trucks of its own kind, is also described for the M1097A1.",
          "The heavy chassis was also armored for peacekeeping: in July 1996 the Department of Defense funded [[ogara-hess|O'Gara-Hess armor]] for 180 M1097s bound for Bosnia.",
        ],
      },
      {
        title: "What came next",
        paragraphs: [
          "The M1097A2 of 1995 brought a 6.5 liter, 160bhp diesel and a four-speed electronically controlled transmission, with gross vehicle weight up to 10,300lb. Its chassis then underpinned the Expanded Capacity Vehicles, including the [[ogara-hess|up-armored M1114]].",
          "Many older trucks got a second life. From 2004 the recapitalization program listed the M1097A1 among the vehicles to be converted to M1025A2 configuration under the R1 designations.",
        ],
      },
    ],
    compare: ["M998", "M1097A1", "M1097A2"],
    field: {
      title: "The M1097 in the field",
      note: "These captions identify the M1097, the heavy variant that preceded the M1097A1.",
      photos: ["p112-img02", "p088-img03", "p122-img02"],
    },
    family: [
      { designation: "M1097", note: "1992. The first heavy variant." },
      { designation: "M1097A2", note: "1995. Bigger engine and a four-speed transmission." },
      { designation: "M1123", note: "1995. Heavy cargo and troop carrier created for the US Marine Corps." },
      { designation: "M1097R1", note: "2004. Recapitalization conversion to M1025A2 configuration." },
    ],
    sources: [
      { label: "Federation of American Scientists: M998 truck", url: "https://man.fas.org/dod-101/sys/land/m998.htm" },
      { label: "Military Factory: HMMWV", url: "https://www.militaryfactory.com/armor/detail.php?armor_id=9" },
      { label: "WarWheels: M1097 HHV and M1123", url: "https://warwheels.net/HummerM1097HHV-M1123index.html" },
    ],
  },
};
