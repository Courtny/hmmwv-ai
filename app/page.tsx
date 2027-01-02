import Link from "next/link";
import { variants, photos, tables, groups, photoById, captionOf } from "@/lib/data";
import { PhotoFigure } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { manuals, manualById, manualPath, credit } from "@/lib/manuals";
import { proceduresFor } from "@/lib/procedures";
import { models, MODELS_PATH } from "@/lib/models";
import { DraftBoard } from "@/lib/DraftBoard";

export const metadata = pageMeta({ title: "Humvee (HMMWV) Variants, Specs and Photos | hmmwv.ai", absoluteTitle: true, description: "Humvee (HMMWV) reference: every factory variant with engine, dimensions and performance data, credited photos, spec tables and Army technical manuals.", path: "/" });

/** An archive image used as page art, with its credit and ID beside it. */
function Art({ id }: { id: string }) {
  const p = photoById(id)!, c = captionOf(p);
  return (
    <figure>
      <Link href={`/photos/${p.id}/`} className="art"><img src={`/${p.image}`} alt={c.alt} width={p.width} height={p.height} /></Link>
      <figcaption>{c.credit ? `Image: ${c.credit} · ` : ""}page {p.page} · {p.id}</figcaption>
    </figure>
  );
}

export default function Home() {
  const featured = photos.filter((p) => p.caption && p.confidence >= 0.9 && p.kind === "photo").slice(0, 6);
  const manual = manualById("tm-9-2815-237-34")!;
  const drawing = manual.data.figures["p216-img01"];
  const index: [string, string, string][] = [
    [`${variants.length} variants with year, engine and transmission`, "Variants", "/variants/"],
    [`${photos.length} images, each with its credit printed beside it`, "Photos", "/photos/"],
    [`${tables.length} spec tables, values as printed`, "Tables", "/tables/"],
    [`${manuals.length} technical manuals with diagrams and parts lists`, "Manuals", "/manuals/"],
    [`An engine bay map and ${models.length - 1} assemblies to take apart in 3D`, "3D models", MODELS_PATH],
  ];
  const ticker = variants.slice(0, 18).map((v) => <span key={v.slug}>{v.designation} · {v.year}</span>);
  return (
    <>
      <DraftBoard>
        <svg className="guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vectorEffect="non-scaling-stroke" d="M0 100L50 0L100 100" /></svg>
        {["p1", "p2", "p3", "p4"].map((c) => <span key={c} className={`plus ${c}`} aria-hidden="true">+</span>)}
        {["tri big-tri", "sqr big-sqr", "tri dot-tri", "sqr dot-sqr"].map((c) => <i key={c} className={`shape ${c}`} aria-hidden="true" />)}
        <Art id="p005-img02" />
      </DraftBoard>
      <section className="band lead">
        <h1>Every Humvee variant, on the record</h1>
        <div><p>A reference archive of factory variants, spec tables, credited photographs and Army technical manuals for the HMMWV.</p></div>
        <Link className="go" href="/variants/"><span>Browse variants</span><span aria-hidden="true">→</span></Link>
      </section>
      <div className="ticker" aria-hidden="true"><div>{ticker}</div><div>{ticker}</div></div>

      <div className="gap" />
      <section className="band statement">
        <div className="side"><span>Which variant is it?</span></div>
        <div className="reveal">
          <h2>One truck, {variants.length} designations, and the paperwork behind them</h2>
          <p>Look up a designation and read its engine, dimensions and performance beside the photographs that show it.</p>
        </div>
        <div className="side"><span>Look it up</span></div>
      </section>

      <div className="gap" />
      <section className="band split">
        <figure className="drawing">
          <div className="art">
            {["tri big-tri", "sqr big-sqr", "tri dot-tri"].map((c) => <i key={c} className={`shape ${c}`} aria-hidden="true" />)}
            <img src={`/${drawing.image}`} alt={drawing.alt ?? drawing.caption ?? "Engine drawing"} width={drawing.width} height={drawing.height} loading="lazy" />
          </div>
          <figcaption>{drawing.id} · {credit(manual, drawing.printed_page)}</figcaption>
        </figure>
        <div>
          <div className="story">
            <div className="kicker">The archive</div>
            <h2>What is on file</h2>
            <p className="big">Variants, spec tables and photographs sit beside Army manuals with drawings, procedures and parts.</p>
            <p className="small">Table values stay as printed. Every image carries its credit, and manual figures point back to the page they came from.</p>
          </div>
          <h3 className="start">Start here:</h3>
          <ul className="index">{index.map(([text, label, href], i) => (
            <li key={href}><Link href={href}><span className="n">{String(i + 1).padStart(2, "0")}</span><span>{text}</span><span>{label} →</span></Link></li>
          ))}</ul>
        </div>
      </section>

      <div className="gap" />
      <div className="band home-sec">
        <section className="sec"><h2>Browse by series</h2>
          <div className="grid">{groups.map((g) => <Link key={g} className="card" href={`/variants/#${encodeURIComponent(g)}`}><strong>{g}</strong><span className="mono">{variants.filter((v) => v.group === g).length} variants</span></Link>)}</div>
        </section>
      </div>
      <div className="band home-sec">
        <section className="sec"><h2>Technical manuals</h2>
          <div className="grid">{manuals.map((m) => (
            <Link key={m.id} className="card" href={manualPath(m)}>
              <strong>{m.number}: {m.subject} {m.noun}</strong>
              <span>{m.title}, {m.date}</span>
              <span className="mono">{m.data.sections.length} sections · {Object.keys(m.data.figures).length} figures{proceduresFor(m.id).length > 0 && ` · ${proceduresFor(m.id).length} interactive procedures`} · PDF</span>
            </Link>
          ))}</div>
        </section>
      </div>
      <div className="band home-sec">
        <section className="sec"><h2>Featured photos</h2><div className="grid">{featured.map((p) => <PhotoFigure key={p.id} p={p} thumb />)}</div></section>
      </div>

      <div className="gap" />
      <section className="band cta">
        <div className="cta-top">
          <h2>Open the manual at the right page</h2>
          <p>Paragraphs, exploded views and parts lists, linked together.</p>
          <Link className="btn" href="/manuals/"><span>Open the manuals</span><span aria-hidden="true">→</span></Link>
        </div>
        <CtaArt />
      </section>
    </>
  );
}

function CtaArt() {
  const p = photoById("p113-img02")!, c = captionOf(p);
  return (
    <figure>
      <div className="art">
        <i className="shape tri big-tri" aria-hidden="true" />
        <img src={`/${p.image}`} alt={c.alt} width={p.width} height={p.height} loading="lazy" />
      </div>
      <figcaption>{c.credit ? `Photo: ${c.credit} · ` : ""}page {p.page} · {p.id}</figcaption>
    </figure>
  );
}
