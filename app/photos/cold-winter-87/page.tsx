import Link from "next/link";
import { coldWinter, catalogUrl, archiveImageLd, COLD_WINTER_PATH, type ArchivePhoto } from "@/lib/archivePhotos";
import { pageMeta, JsonLd, breadcrumbLd } from "@/lib/seo";

const [lead, ...rest] = coldWinter;
const base = pageMeta({
  title: "Marine HMMWVs in Norway, Cold Winter '87",
  description: `${coldWinter.length} public domain photos of early Marine Corps HMMWVs in Norway during the NATO exercise Cold Winter '87, with National Archives links.`,
  path: COLD_WINTER_PATH,
});
export const metadata = { ...base, openGraph: { ...base.openGraph, images: [{ url: `/${lead.image}`, width: lead.width, height: lead.height, alt: lead.caption }] } };

const Credit = ({ p }: { p: ArchivePhoto }) => <div className="mono">Photo: {p.credit} · <a href={catalogUrl(p)}>{p.id}</a></div>;

export default function ColdWinter() {
  return (
    <article className="wrap">
      <JsonLd data={[...coldWinter.map(archiveImageLd), breadcrumbLd([["Home", "/"], ["Photos", "/photos/"], ["Cold Winter '87", COLD_WINTER_PATH]])]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href="/photos/">Photos</Link> › Cold Winter &apos;87</nav>
      <section className="sec">
        <div className="kicker">{coldWinter.length} images · Norway, 1987</div>
        <h1>Cold Winter &apos;87</h1>
        <p style={{ maxWidth: "70ch" }}>Marine Corps HMMWVs in Norway in early 1987, during the NATO exercise Cold Winter &apos;87. These are Department of Defense photos held by the National Archives, which lists them as unrestricted. The archive describes each truck only as M998 series, so exact variants are not named here.</p>
        <figure id={lead.id}>
          <a href={`/${lead.image}`}><img src={`/${lead.image}`} alt={lead.caption} width={lead.width} height={lead.height} /></a>
          <figcaption>{lead.caption}</figcaption>
          <Credit p={lead} />
        </figure>
        <div className="grid">{rest.map((p) => (
          <figure key={p.id} id={p.id}>
            <a href={`/${p.image}`}><img src={`/${p.thumb}`} alt={p.caption} loading="lazy" width={p.width} height={p.height} /></a>
            <figcaption>{p.caption}</figcaption>
            <Credit p={p} />
          </figure>
        ))}</div>
        <p className="mono" style={{ maxWidth: "70ch" }}>Captions are ours. The archive dates every photo February 1, 1987. Its records give the photographer&apos;s initials as J.D. on ten photos and D.J. on one; each credit follows its own record.</p>
      </section>
    </article>
  );
}
