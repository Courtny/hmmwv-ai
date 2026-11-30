import Link from "next/link";
import type { Metadata } from "next";
import { DraftBoard } from "@/lib/DraftBoard";

export const metadata: Metadata = { title: "Page not found", description: "This page is not in the hmmwv.ai Humvee reference. Browse variants, photos, spec tables and technical manuals instead.", robots: { index: false, follow: true } };

const links: [string, string, string][] = [
  ["Every factory variant, by series", "Variants", "/variants/"],
  ["Photographs and diagrams with their credits", "Photos", "/photos/"],
  ["Spec tables, values as printed", "Tables", "/tables/"],
  ["Army technical manuals and parts diagrams", "Manuals", "/manuals/"],
];

/* The numerals are drawn as outlines: font glyphs show their overlapping strokes when unfilled. */
const FOUR = "M80 232L215 60H270V232H312V266H270V300H222V266H80ZM138 232H222V125Z";
const ZERO = "M500 54C583 54 630 107 630 180S583 306 500 306S370 253 370 180S417 54 500 54ZM500 98C449 98 420 130 420 180S449 262 500 262S580 230 580 180S551 98 500 98Z";
/** Construction marks on the corners of the drawing, in its viewBox. */
const ticks: [number, number][] = [[80, 232], [215, 60], [270, 300], [500, 54], [500, 306], [823, 60], [920, 266]];

export default function NotFound() {
  return (
    <>
      <DraftBoard>
        <svg className="guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M0 0L100 100M0 100L100 0M50 0V100M0 50H100" />
        </svg>
        {["p1", "p2", "p3", "p4"].map((c) => <span key={c} className={`plus ${c}`} aria-hidden="true">+</span>)}
        {["tri big-tri", "sqr big-sqr", "tri dot-tri", "sqr dot-sqr"].map((c) => <i key={c} className={`shape ${c}`} aria-hidden="true" />)}
        <svg className="lost" viewBox="0 0 1000 360" aria-hidden="true">
          <path d={FOUR} />
          <path d={ZERO} />
          <path d={FOUR} transform="translate(608 0)" />
          {ticks.map(([x, y]) => <path key={`${x}-${y}`} className="tick" d={`M${x - 9} ${y}h18M${x} ${y - 9}v18`} />)}
        </svg>
        <span className="lost-note">Error 404 · Off the map</span>
      </DraftBoard>
      <section className="band lead">
        <h1>Page not found</h1>
        <div><p>That page is not in the reference. The address may be mistyped, or the page may have moved.</p></div>
        <Link className="go" href="/"><span>Back to home</span><span aria-hidden="true">→</span></Link>
      </section>
      <div className="gap" />
      <nav aria-label="Browse the reference" className="band">
        <ul className="index wide">{links.map(([text, label, href], i) => (
          <li key={href}><Link href={href}><span className="n">{String(i + 1).padStart(2, "0")}</span><span>{text}</span><span>{label} →</span></Link></li>
        ))}</ul>
      </nav>
    </>
  );
}
