import { manuals, manualPath } from "@/lib/manuals";
import { OfflineList } from "@/lib/OfflineList";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Save manuals for offline use", description: "Save Humvee technical manuals on your phone and read, search and zoom them with no signal. Pick the ones for your truck.", path: "/offline/" });

export default function Offline() {
  return (
    <div className="wrap">
      <section className="sec">
        <div className="kicker">Offline</div>
        <h1 className="tm-h1">Manuals with no signal</h1>
        <p className="lede">
          Save the manuals for your truck and they open, search and zoom with no signal. Troubleshooting, wire numbers,
          transmission codes, the DCA pinout and the glossary come along with the first one. Save on Wi-Fi if you can.
        </p>
        <p style={{ margin: 0, maxWidth: "65ch" }}>
          Not included: the original PDFs, full-size scans of redrawn drawings, variant pages, photos and spec tables.
        </p>
        <OfflineList rows={manuals.map((m) => ({ id: m.id, number: m.number, title: `${m.subject} ${m.noun}`, href: manualPath(m) }))} />
      </section>
    </div>
  );
}
