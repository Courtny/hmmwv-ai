import Link from "next/link";
import { notFound } from "next/navigation";
import { variants, photoById, byDesignation, photosFor, dimensionsFor, seriesFor, engineFor, performanceFor, repairBrackets, tables } from "@/lib/data";
import type { SpecBlock, Variant } from "@/lib/data";
import { PhotoFigure } from "@/lib/ui";
import { about } from "@/lib/about";
import type { About } from "@/lib/about";
import { termsIn } from "@/lib/glossary";
import { Chapters, Sources, EntryDrawer } from "@/lib/Entry";
import { manualsFor, manualPath } from "@/lib/manuals";
import type { Manual } from "@/lib/manuals";
import { pageMeta, clip, variantSummary, JsonLd, imageLd, breadcrumbLd, abs } from "@/lib/seo";

export const dynamicParams = false;
export function generateStaticParams() { return variants.map((v) => ({ slug: v.slug })); }

const find = (slug: string) => variants.find((x) => x.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const v = find(slug); if (!v) return {};
  return pageMeta({
    title: `${v.designation}${variants.filter((x) => x.designation === v.designation).length > 1 ? ` (${v.year})` : ""} Humvee: specs, dimensions and photos`,
    description: clip(`${v.designation} HMMWV: ${v.description}. ${v.year}, ${v.engine}, ${v.transmission}. Engine, performance and dimension data with photos.`),
    path: `/variants/${v.slug}/`,
    type: "article",
  });
}

function vehicleLd(v: Variant, dims: ReturnType<typeof dimensionsFor>, pics: ReturnType<typeof photosFor>, docs: Manual[]) {
  return {
    "@type": "Vehicle",
    "@id": abs(`/variants/${v.slug}/#vehicle`),
    name: `${v.designation} HMMWV`,
    model: v.designation,
    description: v.description,
    vehicleModelDate: v.year,
    category: v.group,
    vehicleEngine: { "@type": "EngineSpecification", name: v.engine },
    vehicleTransmission: v.transmission,
    url: abs(`/variants/${v.slug}/`),
    ...(dims && { additionalProperty: dims.columns.slice(1).map((c, i) => ({ "@type": "PropertyValue", name: c, value: repairBrackets(dims.cells[i + 1]) })) }),
    ...(pics.length && { image: pics.slice(0, 5).map(imageLd) }),
    ...(docs.length && { subjectOf: docs.map((m) => ({ "@type": "Book", "@id": abs(`${manualPath(m)}#book`), name: `${m.number}: ${m.title}`, url: abs(manualPath(m)) })) }),
  };
}

export default async function VariantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = find(slug); if (!v) notFound();
  const pics = photosFor(v.designation); const dims = dimensionsFor(v.designation);
  const series = seriesFor(v); const engine = engineFor(v); const perf = performanceFor(v);
  const t8 = tables.find((t) => t.key === "table-08")!;
  const dimMark = dims?.cells[0].match(/\*+$/)?.[0];
  const dimNotes = dimMark ? (t8.footnotes ?? []).filter((f) => f.startsWith(dimMark + " ")) : [];
  const siblings = variants.filter((x) => x.group === v.group && x.slug !== v.slug);
  const extra = about[v.designation];
  const docs = manualsFor(v.designation);
  return (
    <article className="wrap">
      <JsonLd data={[vehicleLd(v, dims, pics, docs.flatMap(([, ms]) => ms)), breadcrumbLd([["Home", "/"], ["Variants", "/variants/"], [v.designation, `/variants/${v.slug}/`]])]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href="/variants/">Variants</Link> › {v.group} › {v.designation}</nav>
      <section className="sec">
        <div className="kicker">{v.group} · {v.year}</div>
        <h1>{v.designation}</h1>
        <p style={{ fontSize: 21, maxWidth: "40ch" }}>{v.description}</p>
        <p className="lede">{variantSummary(v)}</p>
        <div className="grid">
          <div className="card"><span className="mono">Engine</span><strong>{v.engine}</strong></div>
          <div className="card"><span className="mono">Transmission</span><strong>{v.transmission}</strong></div>
          <div className="card"><span className="mono">Source</span><strong>Table 1, page {v.page}</strong></div>
        </div>
      </section>
      {extra && <AboutSection title={`About the ${v.designation}`} about={extra} />}
      {extra?.compare && <CompareSection current={v.designation} designations={extra.compare} />}
      {dims && <section className="sec"><h2>{v.designation} dimensions and weight</h2>
        <div className="tw"><table><caption className="sr">{v.designation} dimensions and weight, Table 8</caption><tbody>{dims.columns.slice(1).map((c, i) => <tr key={c}><th scope="row">{c}</th><td>{repairBrackets(dims.cells[i + 1])}</td></tr>)}</tbody></table></div>
        {dimNotes.map((f) => <p key={f} className="mono">{f}</p>)}
        <div className="mono">Table 8, page {dims.page}.</div></section>}
      {engine && <SpecSection title={`${v.designation} engine and transmission`} table="Table 3" block={engine}
        note={[series?.t3Note, "Swept volume is left out because Table 1 and Table 3 give different figures."].filter(Boolean).join(" ")} />}
      {perf && <SpecSection title={`${v.designation} automotive performance`} table="Table 9" block={perf} />}
      {!series && <section className="sec"><p className="mono">Tables 3 and 9 have no series column for {v.group} vehicles.</p></section>}
      {docs.length > 0 && <ManualsSection designation={v.designation} docs={docs} />}
      {extra?.field && <section className="sec"><h2>{extra.field.title}</h2><p className="lede">{extra.field.note}</p>
        <div className="grid">{extra.field.photos.map((id) => <PhotoFigure key={id} p={photoById(id)!} thumb />)}</div></section>}
      {pics.length > 0 && <section className="sec"><h2>{v.designation} photos ({pics.length})</h2><div className="grid">{pics.map((p) => <PhotoFigure key={p.id} p={p} thumb />)}</div></section>}
      {extra?.family && <section className="sec"><h2>{v.designation} family</h2>
        <div className="grid">{extra.family.map((f) => <Link key={f.designation} href={`/variants/${byDesignation(f.designation).slug}/`} className="card"><strong>{f.designation}</strong><span className="mono">{f.note}</span></Link>)}</div></section>}
      {!extra?.family && siblings.length > 0 && <section className="sec"><h2 className="kicker">Also in this series</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>{siblings.map((s) => <Link key={s.slug} href={`/variants/${s.slug}/`} className="card" style={{ padding: "8px 14px" }}>{s.designation}</Link>)}</div></section>}
    </article>
  );
}

function AboutSection({ title, about }: { title: string; about: About }) {
  return (
    <section className="sec about"><h2>{title}</h2>
      <p className="lede">{about.intro}</p>
      <Chapters chapters={about.chapters} />
      <Sources sources={about.sources} />
      {termsIn(about.chapters).map((id) => <EntryDrawer key={id} id={id} />)}
    </section>
  );
}

function CompareSection({ current, designations }: { current: string; designations: string[] }) {
  const cols = designations.map((d) => {
    const x = byDesignation(d); const dims = dimensionsFor(d);
    const dim = (name: string) => dims?.cells[dims.columns.indexOf(name)];
    const towed = performanceFor(x)?.sections.flatMap((s) => s.rows).find((r) => r.label === "Maximum towed load")?.value;
    return { d, slug: x.slug, values: [x.year, x.engine, x.transmission, dim("Weight: Kerb weight"), dim("Weight: Gross vehicle weight (GVW)"), towed] };
  });
  const labels = ["Date", "Engine", "Transmission", "Kerb weight", "Gross vehicle weight", "Maximum towed load"];
  const title = `${current} compared`;
  return (
    <section className="sec"><h2>{title}</h2>
      <div className="tw"><table><caption className="sr">{title}: {designations.join(", ")}</caption>
        <thead><tr><td />{cols.map((c) => <th key={c.d} scope="col">{c.d === current ? c.d : <Link href={`/variants/${c.slug}/`}>{c.d}</Link>}</th>)}</tr></thead>
        <tbody>{labels.map((l, i) => <tr key={l}><th scope="row">{l}</th>{cols.map((c) => <td key={c.d} style={{ fontWeight: c.d === current ? 600 : 400 }}>{repairBrackets(c.values[i] ?? "n/a")}</td>)}</tr>)}</tbody>
      </table></div>
      <div className="mono">Tables 1, 8 and 9.</div>
    </section>
  );
}

function SpecSection({ title, table, block, note }: { title: string; table: string; block: SpecBlock; note?: string }) {
  return (
    <section className="sec"><h2>{title}</h2>
      <div className="tw"><table><caption className="sr">{title}, {table}</caption><tbody>{block.sections.map((sec) => [
        sec.group ? <tr key={`g-${sec.group}`} className="grp"><td colSpan={2}>{sec.group}</td></tr> : null,
        ...sec.rows.map((r) => <tr key={`${sec.group}-${r.label}`}><th scope="row">{r.label}</th><td>{repairBrackets(r.value)}</td></tr>),
      ])}</tbody></table></div>
      {block.footnotes.map((f) => <p key={f} className="mono">{f}</p>)}
      {note && <p className="mono">{note}</p>}
      <div className="mono">{table}, column &ldquo;{block.column}&rdquo;, page {block.pages.join(" and ")}.</div>
    </section>
  );
}

function ManualsSection({ designation, docs }: { designation: string; docs: ReturnType<typeof manualsFor> }) {
  const n = docs.reduce((k, [, ms]) => k + ms.length, 0);
  return (
    <section className="sec" id="manuals"><h2>{designation} technical manuals ({n})</h2>
      <div className="grid tm-grid tm-grid-sm">{docs.flatMap(([role, ms]) => ms.map((m) => (
        <Link key={m.id} href={manualPath(m)} className="card tm-card tm-card-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/${m.data.cover.image}`} alt={`Cover of ${m.number}`} width={m.data.cover.width} height={m.data.cover.height} loading="lazy" />
          <span className="mono">{role} · {m.date.replace(/,.*$/, "")}</span>
          <strong>{m.number}</strong>
          <span>{m.title}</span>
        </Link>
      )))}</div>
      <div className="mono">Coverage as listed in each manual. Original PDFs on each manual&rsquo;s page.</div>
    </section>
  );
}
