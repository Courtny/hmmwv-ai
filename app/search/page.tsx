import { WIRES, wireHref } from "@/lib/wires";
import { CODES, CODES_PATH, codeId, j1ChecksFor } from "@/lib/transCodes";
import { SYMPTOMS, symptomPath } from "@/lib/symptoms";
import { DCA_PATH } from "@/lib/dca";
import { models, modelPath } from "@/lib/models";
import { variants } from "@/lib/data";
import { SiteSearch, type Quick } from "@/lib/SiteSearch";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Search", description: "Search Humvee manuals, parts lists, wire numbers, transmission codes, variants and photos on hmmwv.ai.", path: "/search/" });

const quick: Quick[] = [
  ...SYMPTOMS.map((s) => ({ href: symptomPath(s), title: s.title, text: s.asks[0], kind: "Troubleshooting", keys: `${s.title} ${s.short} ${s.asks.join(" ")}` })),
  ...CODES.map((c) => ({ href: `${CODES_PATH}#${codeId(c.code)}`, title: `Code ${c.code}: ${c.name}`, text: c.plain, kind: "Trouble code", keys: `${c.code} ${c.name} transmission trouble dtc ${j1ChecksFor(c.code).map((k) => `${k.part} ${k.wires.join(" ")} ohms resistance`).join(" ")}` })),
  ...WIRES.map((w) => ({ href: wireHref(w.n), title: `Wire ${w.n}`, text: `${w.from} to ${w.to.charAt(0).toLowerCase()}${w.to.slice(1)}`, kind: "Wire", keys: `${w.n} ${w.from} ${w.to}` })),
  { href: DCA_PATH, title: "DCA pinout", text: "The round diagnostic connector in front of the shifter", kind: "Reference", keys: "dca diagnostic connector pinout pin ste ice starter jump" },
  ...models.map((m) => ({ href: modelPath(m), title: `${m.title} in 3D`, text: m.lede, kind: "3D model", keys: `3d model exploded view cutaway ${m.title} ${m.short}` })),
  ...variants.map((v) => ({ href: `/variants/${v.slug}/`, title: v.designation, text: v.description, kind: "Variant", keys: v.designation })),
];

export default function Search() {
  return (
    <div className="wrap">
      <section className="sec">
        <div className="kicker">Search</div>
        <h1 className="tm-h1">Search</h1>
        <SiteSearch quick={quick} />
      </section>
    </div>
  );
}
