import Link from "next/link";
import { manualById, manualPath } from "@/lib/manuals";
import { FIELD_MANUAL, M998_MANUAL, pageHref, paraHref, refLabel } from "@/lib/fieldRefs";
import { CIRCUITS, WIRES, WIRES_PATH, wireId } from "@/lib/wires";
import { TROUBLE_PATH } from "@/lib/symptoms";
import { DCA_PATH } from "@/lib/dca";
import { WireList } from "@/lib/WireList";
import { Callout } from "@/lib/Callout";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const TITLE = "Humvee wire numbers: what each one does";
const DESC = "Look up a Humvee wire by the number on its tag: where it runs, what it does, when it has power, and the manual page that shows it.";
export const metadata = pageMeta({ title: TITLE, description: DESC, path: WIRES_PATH, type: "article" });

export default function Wires() {
  const m = manualById(FIELD_MANUAL)!, old = manualById(M998_MANUAL)!;
  const rows = WIRES.map(({ refs, m998, ...w }) => ({
    ...w, id: wireId(w.n),
    refs: refs.map((r) => ({ href: pageHref(r[0]), label: refLabel(r) })),
    m998: m998 ? { href: paraHref(m998), label: `para. ${m998}` } : undefined,
  }));
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${WIRES_PATH}#article`), headline: TITLE, description: DESC, url: abs(WIRES_PATH),
          isBasedOn: { "@type": "Book", name: `${m.number}: ${m.title}, ${m.subject}`, url: abs(manualPath(m)) }, inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["Troubleshooting", TROUBLE_PATH], ["Wire numbers", WIRES_PATH]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href={TROUBLE_PATH}>Troubleshooting</Link> › Wire numbers</nav>
      <section className="sec">
        <div className="kicker">Reference · electrical</div>
        <h1 className="tm-h1">{TITLE}</h1>
        <p className="lede">Read the number off the wire&apos;s tag and type it here. Each entry says where the wire runs, what it does and when it should have power.</p>
        <Callout kind="note" title="Which trucks this covers">
          <p>The entries come from the circuit drawings in <Link href={manualPath(m)}>{m.number}</Link>, which covers the M1113 and M1114. Where the M998 series manual, <Link href={manualPath(old)}>{old.number}</Link>, uses the same number, the entry says so. If it doesn&apos;t say so, check the wire on your own truck first. Earlier owners also rewire things.</p>
        </Callout>
        <WireList rows={rows} circuits={CIRCUITS} />
        <p className="mono" style={{ margin: 0 }}>
          Diagnostic connector pins and their wires are on the <Link href={DCA_PATH}>DCA pinout</Link> page. Wire numbers as printed, read off the page scans.
        </p>
      </section>
    </article>
  );
}
