import Link from "next/link";
import { notFound } from "next/navigation";
import { procedures, procedureBySlug, procedurePath, diagramUrl } from "@/lib/procedures";
import { manualById, manualPath, sectionPath, credit } from "@/lib/manuals";
import { OriginalDrawings } from "@/lib/OriginalDrawings";
import { ProcedureView } from "@/lib/ProcedureView";
import { docIndex } from "@/lib/docLinks";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

export const dynamicParams = false;
export function generateStaticParams() { return procedures.map((p) => ({ manual: p.manualId, slug: p.slug })); }

const lookup = async (params: Promise<{ manual: string; slug: string }>) => {
  const { manual, slug } = await params;
  return procedureBySlug(manual, slug);
};
const what = (section: string) => section.replace(/^\w\. /, "").toLowerCase();
/** Title without bracketed model lists, for the page title and description. */
const short = (title: string) => { const t = title.replace(/\s*\([^)]*\)/g, "").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

export async function generateMetadata({ params }: { params: Promise<{ manual: string; slug: string }> }) {
  const p = await lookup(params); if (!p) return {};
  return {
    ...pageMeta({
      title: `${short(p.title)}: ${what(p.section)} (${p.manual} para. ${p.para})`,
      description: `${short(p.title)}, ${what(p.section)}: ${p.steps.length} steps with ${p.diagrams.length === 1 ? "an interactive parts diagram" : `${p.diagrams.length} interactive parts diagrams`}, from ${p.manual}, page ${p.page}.`,
      path: procedurePath(p),
    }),
    ...(p.draft && { robots: { index: false, follow: true } }),
  };
}

export default async function ProcedurePage({ params }: { params: Promise<{ manual: string; slug: string }> }) {
  const p = await lookup(params); if (!p) notFound();
  const m = manualById(p.manualId)!;
  const para = m.data.sections.find((s) => s.kind === "para" && s.id === p.para);
  // The scans the diagrams were traced from, once each, in diagram order.
  const originals = [...new Set(p.diagrams.map((d) => d.figure))].flatMap((id) => {
    const f = m.data.figures[id];
    return f ? [{ ...f, credit: credit(m, f.printed_page) }] : [];
  });
  const howTo = {
    "@type": "HowTo",
    name: `${p.title}: ${p.section}`,
    ...(p.tools?.length && { tool: p.tools.map((name) => ({ "@type": "HowToTool", name })) }),
    supply: p.parts.map((x) => ({ "@type": "HowToSupply", name: x.name, ...(x.qty && { requiredQuantity: x.qty }) })),
    step: p.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s.text })),
    image: p.diagrams.map((d) => abs(diagramUrl(d))),
  };
  return (
    <article className="wrap wide">
      <JsonLd data={[howTo, breadcrumbLd([["Home", "/"], ["Technical manuals", "/manuals/"], [m.number, manualPath(m)], [p.title, procedurePath(p)]])]} />
      <nav aria-label="Breadcrumb" className="crumb mono">
        <Link href="/manuals/">Technical manuals</Link> › <Link href={manualPath(m)}>{m.number}</Link> ›{" "}
        {para ? <Link href={sectionPath(m, para)}>para. {p.para}</Link> : <>para. {p.para}</>}
      </nav>
      <section className="sec">
        <div className="kicker">{p.manual} · para. {p.para} · page {p.page}</div>
        <h1 className="tm-h1">{p.title}</h1>
        <p className="lede">{p.section}</p>
        {originals.length > 0 && <p className="mono"><a href="#original-drawings">Original drawings ({originals.length}) ↓</a></p>}
        <ProcedureView proc={p} srcs={p.diagrams.map(diagramUrl)} path={procedurePath(p)} docIndex={docIndex} />
        <p className="mono">
          Text transcribed as printed in {p.manual}, from page {p.page}. Torque values and part numbers are the manual&rsquo;s.
          {para && <> The full paragraph, with every figure, is in <Link href={sectionPath(m, para)}>para. {p.para} of the manual</Link>.</>}
        </p>
      </section>
      <OriginalDrawings figures={originals} />
    </article>
  );
}
