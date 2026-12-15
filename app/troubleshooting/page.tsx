import Link from "next/link";
import { SYMPTOMS, TROUBLE_PATH, symptomPath } from "@/lib/symptoms";
import { WIRES, WIRES_PATH } from "@/lib/wires";
import { CODES, CODES_PATH } from "@/lib/transCodes";
import { DCA_PATH } from "@/lib/dca";
import { pageMeta, JsonLd, breadcrumbLd } from "@/lib/seo";

const TITLE = "Humvee electrical troubleshooting";
const DESC = "Start from what the truck is doing: step-by-step Humvee electrical checks from the Army manuals, plus wire number and transmission code lookups.";
export const metadata = pageMeta({ title: TITLE, description: DESC, path: TROUBLE_PATH });

export default function Troubleshooting() {
  return (
    <div className="wrap">
      <JsonLd data={breadcrumbLd([["Home", "/"], ["Troubleshooting", TROUBLE_PATH]])} />
      <section className="sec">
        <div className="kicker">Troubleshooting</div>
        <h1 className="tm-h1">{TITLE}</h1>
        <p className="lede">Start from what the truck is doing. Each page takes the manual&apos;s test chart one check at a time, with what to do for yes and for no.</p>
        <div className="grid">
          {SYMPTOMS.map((s) => (
            <Link key={s.slug} className="card" href={symptomPath(s)}><strong>{s.title}</strong><span>{s.asks[0]}</span><span className="mono">{s.steps.length} checks</span></Link>
          ))}
        </div>
      </section>
      <section className="sec">
        <h2>Look it up</h2>
        <div className="grid">
          <Link className="card" href={WIRES_PATH}><strong>Wire numbers</strong><span>Where a wire runs and when it has power</span><span className="mono">{WIRES.length} wires</span></Link>
          <Link className="card" href={CODES_PATH}><strong>Transmission codes</strong><span>4L80-E trouble codes and how to read them</span><span className="mono">{CODES.length} codes</span></Link>
          <Link className="card" href={DCA_PATH}><strong>DCA pinout</strong><span>The round diagnostic connector in front of the shifter</span><span className="mono">54 pins</span></Link>
        </div>
      </section>
    </div>
  );
}
