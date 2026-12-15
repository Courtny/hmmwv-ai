import Link from "next/link";
import { manualById, manualPath } from "@/lib/manuals";
import { FIELD_MANUAL, pageHref, refLabel } from "@/lib/fieldRefs";
import { CODES, CODES_PATH, codeId } from "@/lib/transCodes";
import { TROUBLE_PATH } from "@/lib/symptoms";
import { Callout } from "@/lib/Callout";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const TITLE = "Humvee transmission trouble codes (4L80-E)";
const DESC = "Every Humvee 4L80-E transmission trouble code from 21 to 87: what it means, what sets it, and how to flash the codes from the TCM.";
export const metadata = pageMeta({ title: TITLE, description: DESC, path: CODES_PATH, type: "article" });

export default function TransmissionCodes() {
  const m = manualById(FIELD_MANUAL)!;
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${CODES_PATH}#article`), headline: TITLE, description: DESC, url: abs(CODES_PATH),
          isBasedOn: { "@type": "Book", name: `${m.number}: ${m.title}, ${m.subject}`, url: abs(manualPath(m)) }, inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["Troubleshooting", TROUBLE_PATH], ["Transmission codes", CODES_PATH]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono"><Link href={TROUBLE_PATH}>Troubleshooting</Link> › Transmission codes</nav>
      <section className="sec">
        <div className="kicker">Reference · transmission</div>
        <h1 className="tm-h1">{TITLE}</h1>
        <p className="lede">The transmission control module (TCM) stores two-digit codes and flashes them on the lamp next to the shift lever marked TRANS-ONLY.</p>
        <Callout kind="note" title="Which trucks this covers">
          <p>From {m.number}, for the M1113 and M1114. The M998 series manuals send you to TM 9-2320-280-20 for code definitions, and this site does not have that one yet. Other 4L80-E Humvees may match, but that has not been checked here. The earlier three-speed 3L80 has no codes.</p>
        </Callout>
        <nav className="chips" aria-label="Jump to a code">{CODES.map((c) => <a key={c.code} href={`#${codeId(c.code)}`}>{c.code}</a>)}</nav>
      </section>

      <section className="sec">
        <h2>Reading the codes</h2>
        <ol className="steps" style={{ maxWidth: "70ch" }}>
          <li>Disconnect the glow plug controller (para. 4-33).</li>
          <li>Connect the diagnostic switch cable to connector J2 on the TCM. Turn the rotary switch to RUN, engine off.</li>
          <li>Turn the diagnostic switch on. The lamp should flash code 12 three times, which means the TCM can report.</li>
          <li>Each stored code then flashes three times, lowest number first. Three more code 12s mark the end.</li>
          <li>Write them down and fix the lowest number first.</li>
          <li>Reconnect the glow plug controller. Codes come back only after the truck has been driven.</li>
        </ol>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
          No code 12? The chart on <Link href={pageHref(445)}>page 2-393</Link> checks the cable by jumping J2 pins A and E, then the lamp circuit, then the TCM. Steps from <Link href={pageHref(444)}>pages 2-392</Link> and <Link href={pageHref(446)}>2-394</Link>.
        </p>
      </section>

      <section className="sec wires">
        <h2>The codes</h2>
        {CODES.map((c) => (
          <div key={c.code} id={codeId(c.code)} className="wire">
            <h3>{c.code}</h3>
            <div>
              <p className="run">{c.name}</p>
              <p>{c.plain}</p>
              <p className="mono">Sets when: {c.sets.join("; ")}.</p>
              <p className="mono">Source: <Link href={pageHref(c.ref[0])}>{refLabel(c.ref)}</Link></p>
            </div>
          </div>
        ))}
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
          Names and conditions are the manual&apos;s. The one-line explanations are ours. The circuit tests for every code are the J1 cable checks, <Link href={pageHref(454)}>from page 2-402</Link>.
        </p>
      </section>
    </article>
  );
}
