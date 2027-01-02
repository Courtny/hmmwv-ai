import Link from "next/link";
import { notFound } from "next/navigation";
import { CIRCUITS, ELECTRICAL_PATH, circuitPath } from "@/lib/electrical";
import CircuitDiagram, { type WireInfo } from "@/lib/CircuitDiagram";
import { manualById, manualPath, credit, show } from "@/lib/manuals";
import { FIELD_MANUAL, pageHref, paraHref, refLabel } from "@/lib/fieldRefs";
import { SYMPTOMS, symptomPath } from "@/lib/symptoms";
import { WIRES, wireHref } from "@/lib/wires";
import { models, modelPath } from "@/lib/models";
import { Callout } from "@/lib/Callout";
import { pageMeta, clip, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const M998 = "tm-9-2320-280-20-2";
export const dynamicParams = false;
export const generateStaticParams = () => CIRCUITS.map((c) => ({ slug: c.slug }));
type P = { params: Promise<{ slug: string }> };
const find = async (p: P["params"]) => { const { slug } = await p; return CIRCUITS.find((c) => c.slug === slug); };

export async function generateMetadata({ params }: P) {
  const c = await find(params); if (!c) return {};
  return pageMeta({ title: `Humvee ${c.title.toLowerCase()}: wires, voltages and how it works`, description: clip(c.lead), path: circuitPath(c), type: "article" });
}

export default async function CircuitPage({ params }: P) {
  const c = await find(params); if (!c) notFound();
  const m = manualById(FIELD_MANUAL)!, old = manualById(M998), f = m.data.figures[c.figure], map = models.find((x) => x.slug === "electrical-map");
  const used = [...new Set(c.runs.flatMap((r) => (r.wire ? [r.wire] : [])))];
  const wires: Record<string, WireInfo> = Object.fromEntries(used.map((n) => { const w = WIRES.find((x) => x.n === n)!; return [n, { from: w.from, to: w.to, does: w.does, href: wireHref(n) }]; }));
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${circuitPath(c)}#article`), headline: c.title, description: clip(c.lead), url: abs(circuitPath(c)),
          isBasedOn: { "@type": "Book", name: `${m.number}: ${m.title}, ${m.subject}`, url: abs(manualPath(m)) }, inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["Electrical system", ELECTRICAL_PATH], [c.short, circuitPath(c)]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href={ELECTRICAL_PATH}>Electrical system</Link> › {c.short}</nav>
      <section className="sec about">
        <div className="kicker">Electrical · circuit</div>
        <h1 className="tm-h1">{c.title}</h1>
        <p className="lede">{c.lead}</p>
        <Callout kind="danger"><p>There is battery voltage at the protective control box and the starter at all times. Disconnect the negative battery cable before unplugging the box or loosening a heavy cable.</p></Callout>
      </section>

      <section className="sec">
        <h2>The circuit, live</h2>
        <CircuitDiagram circuit={c} wires={wires} />
      </section>

      <section className="sec">
        <h2>What to expect on a meter</h2>
        <dl className="ckt-num">
          {c.numbers.map(([k, v, ref]) => <div key={k}><dt>{k}</dt><dd>{v} <Link className="mono" href={pageHref(ref[0])}>{refLabel(ref)}</Link></dd></div>)}
        </dl>
      </section>

      <section className="sec">
        <h2>How it works</h2>
        <ul className="facts">
          {c.facts.map((x) => <li key={x.t}><p>{x.t}</p><p className="mono"><Link href={pageHref(x.ref[0])}>{refLabel(x.ref)}</Link></p></li>)}
        </ul>
        {c.owner && <Callout kind="note" title="Not from the manual"><ul>{c.owner.map((t) => <li key={t}>{t}</li>)}</ul></Callout>}
      </section>

      <section className="sec">
        <h2>When it does not work</h2>
        <div className="grid">
          {c.trouble.map((slug) => { const s = SYMPTOMS.find((x) => x.slug === slug)!; return <Link key={slug} className="card" href={symptomPath(s)}><strong>{s.title}</strong><span>Follow the manual's checks, one voltage at a time.</span></Link>; })}
          {map && <Link className="card" href={`${modelPath(map)}`}><strong>See where the parts sit</strong><span>3D map of the electrical parts. Pick {c.layer} to light up this circuit.</span></Link>}
        </div>
      </section>

      <section className="sec">
        <h2>Replacing the parts</h2>
        <div className="grid">
          {old && c.procedures.map(([label, para]) => <Link key={para} className="card" href={paraHref(para, M998)}><strong>{label}</strong><span>{old.number}, para. {para}</span></Link>)}
        </div>
      </section>

      <section className="sec">
        <h2>The manual's drawing</h2>
        <figure className="tm-fig" id={c.figure}>
          <a href={`/${f.image}`}><img src={`/${f.image}`} alt={f.alt ?? c.title} width={f.width} height={f.height} loading="lazy" /></a>
          <figcaption><span className="mono">{c.figure} · {credit(m, f.printed_page)}</span>{f.alt && <span>{show(f.alt)}</span>}</figcaption>
        </figure>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>Redrawn and restated from {m.number} (M1113 and M1114), read off the page scans. M998 series trucks share these wire numbers; some have a distribution box in place of the protective control box. Nobody has checked these values on a truck for this site yet.</p>
      </section>
    </article>
  );
}
