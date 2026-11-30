import Link from "next/link";
import { glossary, entryPath } from "@/lib/glossary";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const DESCRIPTION = "Background on the makers, armor and programs that come up around the Humvee (HMMWV).";
export const metadata = pageMeta({ title: "Humvee (HMMWV) glossary", description: DESCRIPTION, path: "/glossary/" });

const entries = Object.entries(glossary).sort(([, a], [, b]) => a.title.localeCompare(b.title));

export default function Glossary() {
  return (
    <div className="wrap"><section className="sec">
      <JsonLd data={[
        { "@type": "DefinedTermSet", "@id": abs("/glossary/#set"), name: "Humvee (HMMWV) glossary", url: abs("/glossary/") },
        breadcrumbLd([["Home", "/"], ["Glossary", "/glossary/"]]),
      ]} />
      <div className="kicker">Reference</div><h1>Glossary</h1>
      <p className="lede">{DESCRIPTION}</p>
      <div className="grid">{entries.map(([id, e]) => (
        <Link key={id} href={entryPath(id)} className="card"><span className="mono">{e.category}</span><strong style={{ fontSize: 20 }}>{e.title}</strong><span>{e.intro}</span></Link>))}</div>
    </section></div>
  );
}
