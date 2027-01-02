import Link from "next/link";
import { CIRCUITS, BASICS, ELECTRICAL_PATH, circuitPath } from "@/lib/electrical";
import { FIELD_MANUAL, pageHref, refLabel } from "@/lib/fieldRefs";
import { manualById } from "@/lib/manuals";
import { WIRES_PATH } from "@/lib/wires";
import { DCA_PATH } from "@/lib/dca";
import { TROUBLE_PATH } from "@/lib/symptoms";
import { models, modelPath, poster, posterAlt } from "@/lib/models";
import { Callout } from "@/lib/Callout";
import { pageMeta, JsonLd, breadcrumbLd } from "@/lib/seo";

const LEDE = "How the Humvee's 24 volt system works, one circuit at a time. Each circuit has a live diagram: pick a switch position and see which wires carry current and what you should measure on them.";
export const metadata = pageMeta({ title: "Humvee electrical system guide", description: LEDE, path: ELECTRICAL_PATH });

export default function ElectricalPage() {
  const m = manualById(FIELD_MANUAL)!, map = models.find((x) => x.slug === "electrical-map");
  return (
    <article className="wrap">
      <JsonLd data={[breadcrumbLd([["Home", "/"], ["Electrical system", ELECTRICAL_PATH]])]} />
      <section className="sec about">
        <div className="kicker">Guide · electrical</div>
        <h1 className="tm-h1">Electrical system</h1>
        <p className="lede">{LEDE}</p>
        <Callout kind="danger"><p>The batteries can deliver hundreds of amps. Disconnect the negative battery cable before unplugging the protective control box or working on the heavy cables, and keep rings and tools away from the battery terminals.</p></Callout>
      </section>

      <section className="sec">
        <h2>Circuits</h2>
        <div className="grid">
          {CIRCUITS.map((c) => <Link key={c.slug} className="card" href={circuitPath(c)}><strong>{c.title}</strong><span>{c.lead.split(". ")[0]}.</span></Link>)}
        </div>
        <p className="mono" style={{ margin: 0 }}>Charging, lights, gauges and grounds come next. Until then, their wires are in the <Link href={WIRES_PATH}>wire lookup</Link> and their checks are under <Link href={TROUBLE_PATH}>troubleshooting</Link>.</p>
      </section>

      <section className="sec">
        <h2>How 24 volts works here</h2>
        <ul className="facts">
          {BASICS.map((f) => <li key={f.t}><p>{f.t}</p><p className="mono"><Link href={pageHref(f.ref[0])}>{refLabel(f.ref)}</Link></p></li>)}
        </ul>
      </section>

      {map && (
        <section className="sec">
          <h2>Where the parts sit</h2>
          <Link className="ckt-map" href={modelPath(map)}>
            <img src={poster(map)} alt={posterAlt(map)} width={1200} height={800} loading="lazy" />
            <span><strong>{map.title}</strong>{map.lede}</span>
          </Link>
        </section>
      )}

      <section className="sec">
        <h2>Look things up</h2>
        <div className="grid">
          <Link className="card" href={WIRES_PATH}><strong>Wire numbers</strong><span>Where each numbered wire starts, ends and what it does.</span></Link>
          <Link className="card" href={DCA_PATH}><strong>DCA pinout</strong><span>The diagnostic connector, pin by pin.</span></Link>
          <Link className="card" href={TROUBLE_PATH}><strong>Troubleshooting</strong><span>Start from the symptom and follow the checks.</span></Link>
        </div>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>Written from {m.number} (M1113 and M1114), read off the page scans. M998 series trucks share these circuits and wire numbers; some have a distribution box where this says protective control box. Nobody has checked these values on a truck for this site yet.</p>
      </section>
    </article>
  );
}
