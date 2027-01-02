import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { models, modelBySlug, modelPath, poster, platesOf, MODELS_PATH } from "@/lib/models";
import { ModelStage } from "@/lib/ModelStage";
import { Callout } from "@/lib/Callout";
import { linkDocs } from "@/lib/docLinks";
import { pageMeta, clip, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => models.map((m) => ({ slug: m.slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const m = modelBySlug((await params).slug);
  return m ? pageMeta({ title: `Humvee ${m.short.toLowerCase()} in 3D: parts and how it works`, description: clip(`${m.lede} Exploded view with part numbers.`), path: modelPath(m), type: "article" }) : {};
}

export default async function ModelPage({ params }: Props) {
  const m = modelBySlug((await params).slug);
  if (!m) notFound();
  const plates = platesOf(m), i = models.indexOf(m), prev = models[i - 1], next = models[i + 1];
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${modelPath(m)}#article`), headline: `${m.title} in 3D`, description: m.lede, url: abs(modelPath(m)), image: abs(poster(m)), inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["3D models", MODELS_PATH], [m.title, modelPath(m)]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href={MODELS_PATH}>3D models</Link> › {m.title}</nav>
      <section className="sec mdl-head">
        <h1 className="tm-h1">{m.title}</h1>
        <p className="lede">{m.lede}</p>
        <p className="mono" style={{ margin: 0 }}>{m.fits} Illustration, not to scale.</p>
        {m.danger && <Callout kind="danger"><p>{m.danger}</p></Callout>}
      </section>
      <ModelStage model={m} poster={poster(m)} plates={plates} />
      <section className="sec">
        <h2>How it works</h2>
        <div className="grid">{m.how.map(([t, d]) => <div key={t} className="card"><strong>{t}</strong><span>{d}</span></div>)}</div>
      </section>
      <section className="sec">
        <h2>Order of teardown</h2>
        <ol className="mdl-steps">{m.steps.slice(1).map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="mono" style={{ margin: 0 }}>Shortened from {linkDocs(m.order, m.manual)}. Use the full procedure for real work.</p>
      </section>
      <section className="sec">
        <h2>What it is based on</h2>
        <Callout kind="note" title="An illustration, not a drawing to build from">
          <p>Do not measure or make parts from this model.</p>
          {m.basis.map((b) => <p key={b}>{b}</p>)}
        </Callout>
        <p style={{ margin: 0 }}>Part names, numbers and quantities come from {plates.map((p, k) => <Fragment key={p.id}>{k > 0 && (k === plates.length - 1 ? " and " : ", ")}<Link href={p.href}>{p.label}</Link></Fragment>)}. They are the printed values, which may have been replaced since.</p>
        <nav className="tm-pager" aria-label="Models">
          {prev ? <Link href={modelPath(prev)} rel="prev"><span className="mono">Previous</span><span>{prev.title}</span></Link> : <span />}
          {next ? <Link href={modelPath(next)} rel="next"><span className="mono">Next</span><span>{next.title}</span></Link> : <span />}
        </nav>
      </section>
    </article>
  );
}
