import Link from "next/link";
import { notFound } from "next/navigation";
import { manualById, manualPath, credit, show } from "@/lib/manuals";
import { FIELD_MANUAL, pageHref, refLabel } from "@/lib/fieldRefs";
import { SYMPTOMS, TROUBLE_PATH, symptomPath } from "@/lib/symptoms";
import { WIRES, wireHref } from "@/lib/wires";
import { DCA_PATH } from "@/lib/dca";
import { wireText, plainText } from "@/lib/wireText";
import { Callout } from "@/lib/Callout";
import { pageMeta, clip, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => SYMPTOMS.map((s) => ({ slug: s.slug }));
type P = { params: Promise<{ slug: string }> };
const find = async (p: P["params"]) => { const { slug } = await p; return SYMPTOMS.find((s) => s.slug === slug); };

export async function generateMetadata({ params }: P) {
  const s = await find(params); if (!s) return {};
  return pageMeta({ title: `Humvee: ${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}`, description: clip(plainText(s.lead)), path: symptomPath(s), type: "article" });
}

export default async function SymptomPage({ params }: P) {
  const s = await find(params); if (!s) notFound();
  const m = manualById(FIELD_MANUAL)!, f = m.data.figures[s.figure];
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${symptomPath(s)}#article`), headline: s.title, description: clip(plainText(s.lead)), url: abs(symptomPath(s)),
          isBasedOn: { "@type": "Book", name: `${m.number}: ${m.title}, ${m.subject}`, url: abs(manualPath(m)) }, image: abs(`/${f.image}`), inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["Troubleshooting", TROUBLE_PATH], [s.short, symptomPath(s)]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href={TROUBLE_PATH}>Troubleshooting</Link> › {s.short}</nav>
      <section className="sec about">
        <div className="kicker">Troubleshooting · electrical</div>
        <h1 className="tm-h1">{s.title}</h1>
        <p className="lede">{wireText(s.lead)}</p>
        {s.danger && <Callout kind="danger"><ul>{s.danger.map((t) => <li key={t}>{t}</li>)}</ul></Callout>}
        {s.caution && <Callout kind="caution"><ul>{s.caution.map((t) => <li key={t}>{t}</li>)}</ul></Callout>}
        {s.box && <Callout kind="note" title="Distribution box trucks"><p>Some M998 series trucks have a distribution box where these checks say protective control box. The manual uses the same checks for both.</p></Callout>}
        {s.first?.map((t) => <p key={t} style={{ maxWidth: "70ch" }}>{wireText(t)}</p>)}
      </section>

      <section className="sec">
        <h2>The checks</h2>
        <ol className="checks">
          {s.steps.map((x, i) => (
            <li key={i} id={`step-${i + 1}`}>
              <span className="n" aria-hidden="true">{i + 1}</span>
              <div>
                <p className="ask">{wireText(x.ask)}</p>
                {x.how && <p>{wireText(x.how)}</p>}
                <dl>
                  <div><dt>Yes</dt><dd>{wireText(x.yes)}</dd></div>
                  <div><dt>No</dt><dd>{wireText(x.no)}</dd></div>
                </dl>
                <p className="mono"><Link href={pageHref(x.ref[0])}>{refLabel(x.ref)}</Link></p>
              </div>
            </li>
          ))}
        </ol>
        {s.after && <p style={{ margin: 0, maxWidth: "70ch" }}>{wireText(s.after)}</p>}
        {s.extra && <Callout kind="note" title="Not from the manual"><p>{wireText(s.extra)}{s.slug === "wont-crank" && <> <Link href={DCA_PATH}>Open the pinout</Link>.</>}</p></Callout>}
      </section>

      <section className="sec">
        <h2>Wires in this circuit</h2>
        <div className="grid">
          {s.wires.map((n) => { const w = WIRES.find((x) => x.n === n)!; return <Link key={n} className="card" href={wireHref(n)}><strong>{n}</strong><span>{w.from} to {w.to.charAt(0).toLowerCase() + w.to.slice(1)}</span></Link>; })}
        </div>
      </section>

      <section className="sec">
        <h2>The circuit</h2>
        <figure className="tm-fig" id={s.figure}>
          <a href={`/${f.image}`}><img src={`/${f.image}`} alt={f.alt ?? s.title} width={f.width} height={f.height} loading="lazy" /></a>
          <figcaption><span className="mono">{s.figure} · {credit(m, f.printed_page)}</span>{f.alt && <span>{show(f.alt)}</span>}</figcaption>
        </figure>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
Checks restated from {m.number} (M1113 and M1114) and compared with the same charts in TM 9-2320-280-20-1 (M998 series, not on this site yet). Page links go to the first. Nobody has walked these steps on a truck for this site yet.
        </p>
      </section>
    </article>
  );
}
