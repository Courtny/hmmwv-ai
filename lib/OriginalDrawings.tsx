import type { Figure } from "./manuals";

/** The manual's own drawings, as scanned, under a procedure: each opens full size. */
export function OriginalDrawings({ figures }: { figures: (Figure & { credit: string })[] }) {
  if (!figures.length) return null;
  return (
    <section className="sec" id="original-drawings">
      <h2>Original {figures.length === 1 ? "drawing" : "drawings"}</h2>
      <p style={{ maxWidth: "70ch", margin: 0 }}>As printed in the manual, before tracing. Select a drawing to open it full size.</p>
      <div className="grid originals">
        {figures.map((f) => (
          <figure key={f.id}>
            <a href={`/${f.image}`} target="_blank" rel="noopener">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/${f.thumb}`} alt={f.alt ?? `Original drawing ${f.id}`} width={f.width} height={f.height} loading="lazy" />
            </a>
            <figcaption className="mono">{f.id} · {f.credit}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
