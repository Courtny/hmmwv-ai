import Link from "next/link";
import { manualById, manualPath } from "@/lib/manuals";
import { FIELD_MANUAL, pageHref, refLabel } from "@/lib/fieldRefs";
import { CODES, CODES_PATH, codeId, J1_CHECKS, J1_REF, j1ChecksFor } from "@/lib/transCodes";
import { TROUBLE_PATH } from "@/lib/symptoms";
import { Callout } from "@/lib/Callout";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const TITLE = "Humvee transmission trouble codes (4L80-E)";
const DESC = "Every Humvee 4L80-E transmission trouble code from 21 to 87: what it means, what sets it, the meter readings that test each solenoid and sensor, and how to flash the codes.";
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
<p>Humvees with the four-speed 4L80-E. The codes are from {m.number} (M1113 and M1114). TM 9-2320-280-20-1 (M998 series, not on this site yet) lists the same 25 codes with the same conditions and the same J1 resistance readings. The earlier three-speed 3L80 has no codes.</p>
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

      <section className="sec" id="j1">
        <h2>Resistance checks at J1</h2>
        <p style={{ margin: 0, maxWidth: "70ch" }}>
          J1 is the harness connector at the TCM. These readings test each solenoid and sensor through the harness, so you can tell bad wiring from a bad part before you buy a TCM. Ignition off, J1 unplugged, meter on the harness side. (The chart says only ignition off. Unplugging J1 is how you reach the pins.)
        </p>
        <div className="tw j1t">
          <table style={{ minWidth: 0 }}>
            <caption className="sr">J1 resistance measurements with ignition off, {m.number}, {refLabel(J1_REF)}</caption>
            <thead><tr><th scope="col">Circuit</th><th scope="col">J1 pins</th><th scope="col">Should read</th><th scope="col">Code</th></tr></thead>
            <tbody>
              {J1_CHECKS.map((k) => (
                <tr key={k.id}>
                  <th scope="row" style={{ textTransform: "none", whiteSpace: "normal" }}>{k.part}<br /><span className="mono" style={{ fontSize: 13, fontWeight: 400 }}>{k.wires.join(", ")}</span></th>
                  {/* Pin letters are case sensitive: no upper-casing here. */}
                  <td className="mono" style={{ textTransform: "none", whiteSpace: "normal" }}>{k.pins[0]} to {k.pins[1]}</td>
                  <td style={{ whiteSpace: "normal" }}>{k.read}</td>
                  <td className="mono" style={{ whiteSpace: "normal" }}>
                    {k.codes.length ? k.codes.map((c, i) => <span key={c}>{i > 0 && ", "}<a href={`#${codeId(c)}`}>{c}</a></span>) : "none"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
          Pin letters are case sensitive: s and S are different pins. Check the connector pins before you push a probe in. If a reading is off, the code below says which wire to check. For the two battery negative rows, go to <Link href={pageHref(457)}>page 2-405</Link>. Readings and the J1 pin layout are on <Link href={pageHref(J1_REF[0])}>{refLabel(J1_REF)}</Link>. The voltage checks, with the ignition on, are on <Link href={pageHref(454)}>page 2-402</Link>.
        </p>
        <Callout kind="conflict" title="Working from TM 9-2320-280-20-1?">
          <p>The readings match, but its flowcharts for a low reading on the solenoids and the temperature sensor (pages 2-438 to 2-441 and 2-443) print yes and no the other way round. With the transmission connector unplugged, continuity between the two J1 pins means the wires are shorted, so the steps here follow {m.number}. Its 1-2 shift solenoid flowchart also says J1 pin S where both charts say pin E.</p>
        </Callout>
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
              {j1ChecksFor(c.code).map((k) => (
                <div key={k.id} className="j1">
                  <p><b>Meter check:</b> J1 pin {k.pins[0]} to pin {k.pins[1]}, ignition off. Should read {k.read}.</p>
                  {k.high && <p><b>Too high:</b> {k.high}</p>}
                  {k.low && <p><b>Too low:</b> {k.low}</p>}
                  {k.off && <p><b>Out of range:</b> {k.off}</p>}
                  {k.note && <p><b>Note:</b> {k.note}</p>}
                  <p className="mono">Check from <Link href={pageHref(k.ref[0])}>{refLabel(k.ref)}</Link></p>
                </div>
              ))}
              <p className="mono">Source: <Link href={pageHref(c.ref[0])}>{refLabel(c.ref)}</Link></p>
            </div>
          </div>
        ))}
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
          Names and conditions are the manual&apos;s. The one-line explanations are ours. The manual says to run the <a href="#j1">J1 cable checks</a> for any code.
        </p>
      </section>
    </article>
  );
}
