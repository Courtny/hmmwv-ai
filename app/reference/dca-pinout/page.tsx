import Link from "next/link";
import { manualById, manualPath, sectionPath, credit, pdfUrl, show } from "@/lib/manuals";
import { DCA_ALL, DCA_FIGURE, DCA_MANUAL, DCA_PATH, DCA_PINS } from "@/lib/dca";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

const TITLE = "STE/ICE-R diagnostic connector (DCA) pinout";
const LEAD =
  "Which vehicle wire lands on which pin of the STE/ICE-R diagnostic connector assembly (DCA), the round 54-pin connector in front of the shifter. Fifteen pins carry a vehicle wire; S is the starter solenoid and T is the starter's battery terminal.";

export const metadata = pageMeta({ title: TITLE, description: LEAD, path: DCA_PATH, type: "article" });

export default function DcaPinout() {
  const m = manualById(DCA_MANUAL)!;
  const f = m.data.figures[DCA_FIGURE];
  const sec = (id: string) => m.data.sections.find((s) => s.kind === "para" && s.id === id);
  const p245 = sec("2-45"), p246 = sec("2-46"), p227 = sec("2-27");
  const wired = new Set(DCA_PINS.map((p) => p.pin));
  const open = DCA_ALL.filter((p) => !wired.has(p));
  const src = `${m.number}, foldout FO-15`;
  return (
    <article className="wrap">
      <JsonLd data={[
        { "@type": "TechArticle", "@id": abs(`${DCA_PATH}#article`), headline: TITLE, description: LEAD, url: abs(DCA_PATH),
          isBasedOn: { "@type": "Book", name: `${m.number}: ${m.title}, ${m.subject}`, url: abs(manualPath(m)) },
          image: abs(`/${f.image}`), inLanguage: "en", isAccessibleForFree: true },
        breadcrumbLd([["Home", "/"], ["Technical manuals", "/manuals/"], [TITLE, DCA_PATH]]),
      ]} />
      <nav aria-label="Breadcrumb" className="crumb mono">
        <Link href="/manuals/">Technical manuals</Link> › Reference › DCA pinout
      </nav>
      <section className="sec about">
        <div className="kicker">Reference · electrical</div>
        <h1 className="tm-h1">{TITLE}</h1>
        <p className="lede">{LEAD}</p>
        <p className="mono" style={{ margin: 0 }}>
          From {src} (M1113/M1114), {f.printed_page ? `page ${f.printed_page}. ` : ""}
          <a href={pdfUrl(m, f.page)}>Open the original PDF at the foldout</a>.
          {p245 && <> The DCA tests are in <Link href={sectionPath(m, p245)}>paragraph 2-45, DCA troubleshooting</Link>.</>}
        </p>
      </section>

      <section className="sec">
        <h2>Wired pins</h2>
        <div className="tw">
          <table style={{ minWidth: 0 }}>
            <caption className="sr">DCA pins with a vehicle wire, {src}</caption>
            <thead><tr><th scope="col">Pin</th><th scope="col">Wire</th><th scope="col">Goes to</th></tr></thead>
            <tbody>
              {DCA_PINS.map((p) => (
                <tr key={p.pin}>
                  {/* Pin letters are case sensitive: no upper-casing here. */}
                  <th scope="row" style={{ textTransform: "none", fontSize: 18 }}>{p.pin}</th>
                  <td className="mono">{p.wire}</td>
                  <td style={{ whiteSpace: "normal" }}>{p.to}{p.note && <><br /><span className="mono" style={{ fontSize: 13 }}>{p.note}</span></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mono" style={{ margin: 0 }}>
          Pin letters are case sensitive: lower-case c, d, f, u and v are separate pins from C, D, F, U and V. Wire numbers as printed.
        </p>
        <p style={{ margin: 0, maxWidth: "70ch" }}>
          The three transducers named in paragraph 2-45 account for most of the list: the current shunt (four wires besides the battery cables), the four-wire fuel supply transducer and the two-wire pulse tachometer. The rest are starter and power stud sense leads.
        </p>
      </section>

      <section className="sec about">
        <h2>Jumping S to T</h2>
        <p style={{ maxWidth: "70ch" }}>
          Because S goes to the starter solenoid and T to the starter&apos;s battery terminal, a jumper between them energizes the solenoid directly. Mechanics use this to split a no-crank fault: it bypasses the protective control box and the neutral start switch. This check is shop practice, not a procedure printed in the manual.
        </p>
        <ul className="mono" style={{ margin: 0, maxWidth: "70ch" }}>
          <li>Transmission in N and parking brake set before you touch the pins. Nothing stops the engine cranking in gear.</li>
          <li>T is live battery voltage. Keep hands and tools clear of the belts and fan.</li>
          <li>Cranks normally: look at the neutral start switch, the protective control box and the 74A circuit.</li>
          <li>Does not crank: check T to ground for battery voltage, then the starter and its cables.</li>
          <li>Cranking is not starting. The engine still needs the rotary switch in RUN to power the fuel solenoid.</li>
        </ul>
        {p227 && (
          <p className="mono" style={{ margin: 0 }}>
            Circuit drawings: <Link href={`${sectionPath(m, p227)}#p153-img01`}>battery circuit, page 2-93</Link>, and <Link href={`${sectionPath(m, p227)}#p154-img01`}>starter circuit</Link>, in paragraph 2-27.
          </p>
        )}
      </section>

      <section className="sec">
        <h2>The diagram</h2>
        <figure className="tm-fig" id={DCA_FIGURE}>
          <a href={`/${f.image}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/${f.image}`} alt={f.alt ?? "DCA wiring diagram"} width={f.width} height={f.height} loading="lazy" />
          </a>
          <figcaption>
            <span className="mono">{DCA_FIGURE} · FO-15 DCA functional flow and location of parts · {credit(m, f.printed_page)}</span>
            {f.alt && <span>{show(f.alt)}</span>}
          </figcaption>
        </figure>
      </section>

      <section className="sec about">
        <h2>Pins with no vehicle wire</h2>
        <p className="mono" style={{ margin: 0, maxWidth: "70ch" }}>{open.join(" · ")}</p>
        <p style={{ maxWidth: "70ch" }}>
          The foldout draws these {open.length} positions with no wire from the truck. Inside the DCA, groups of them are tied together and three resistors (one 3.48 K, two 4.02 K) sit across others, which the test set reads. Do not read a voltage or a signal into them.
        </p>
      </section>

      <section className="sec about">
        <h2>Finding the pins on the connector</h2>
        <p style={{ maxWidth: "70ch" }}>
          FO-15 is a wiring schematic, not a view of the connector face, so it does not show where each letter sits. The letters are molded into the rubber insert beside each hole; with the cap off and a light at an angle they usually read. Two things circulating online do not match this drawing: a round &quot;J1&quot; face diagram, which belongs to an older vehicle&apos;s connector, and a pin list that gives functions for A through D, G, H, K and L, pins that carry no vehicle wire here.
        </p>
        <p className="mono" style={{ margin: 0 }}>
          This page covers the M1113/M1114 manual. The M998 series uses the STE/ICE-R DCA too; check its wiring against TM 9-2320-280-20 before relying on a pin.
        </p>
        {p246 && <p className="mono" style={{ margin: 0 }}>Test numbers and VTM use: <Link href={sectionPath(m, p246)}>paragraph 2-46, STE/ICE-R test procedures</Link>.</p>}
      </section>
    </article>
  );
}
