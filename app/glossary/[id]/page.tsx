import Link from "next/link";
import { byDesignation, photoById } from "@/lib/data";
import { about } from "@/lib/about";
import { glossary, entryPath, termsIn } from "@/lib/glossary";
import { entryOf, Chapters, Sources, EntryDrawer, EntryPhotos } from "@/lib/Entry";
import { pageMeta, clip, JsonLd, breadcrumbLd, abs } from "@/lib/seo";
import { OG_SIZE } from "@/lib/og";

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(glossary).map((id) => ({ id })); }

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params; const e = entryOf(id);
  const meta = pageMeta({ title: `${e.title}: Humvee glossary`, description: clip(e.intro), path: entryPath(id), type: "article", image: e.photos && photoById(e.photos[0]) });
  // An entry without photos shares the glossary card.
  if (!e.photos?.length) meta.openGraph = { ...meta.openGraph, images: [{ url: "/glossary/opengraph-image/", ...OG_SIZE, alt: "hmmwv.ai: Humvee Glossary" }] };
  return meta;
}

export default async function EntryPage({ params }: Props) {
  const { id } = await params; const e = entryOf(id);
  const terms = termsIn(e.chapters).filter((t) => t !== id);
  // Variant pages whose background opens this entry.
  const mentions = Object.entries(about).filter(([, a]) => termsIn(a.chapters).includes(id)).map(([d]) => d);
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "DefinedTerm", "@id": abs(`${entryPath(id)}#term`), name: e.title, description: e.intro, url: abs(entryPath(id)), inDefinedTermSet: abs("/glossary/#set") },
        breadcrumbLd([["Home", "/"], ["Glossary", "/glossary/"], [e.title, entryPath(id)]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href="/glossary/">Glossary</Link> › {e.category} › {e.title}</nav>
      <section className="sec about">
        <div className="kicker">{e.category}</div>
        <h1>{e.title}</h1>
        <p className="lede">{e.intro}</p>
        <Chapters chapters={e.chapters} />
        <Sources sources={e.sources} />
        {terms.map((t) => <EntryDrawer key={t} id={t} />)}
      </section>
      {e.photos && <section className="sec"><h2>Photos</h2><div className="grid"><EntryPhotos ids={e.photos} /></div></section>}
      <Links title="Variants in this entry" designations={e.variants} />
      <Links title="Mentioned on" designations={mentions} />
    </article>
  );
}

function Links({ title, designations }: { title: string; designations?: string[] }) {
  if (!designations?.length) return null;
  return (
    <section className="sec"><h2 className="kicker">{title}</h2>
      <div className="grid">{designations.map((d) => { const v = byDesignation(d); return (
        <Link key={d} href={`/variants/${v.slug}/`} className="card"><strong>{d}</strong><span className="mono">{v.year}</span><span>{v.description}</span></Link>); })}</div>
    </section>
  );
}
