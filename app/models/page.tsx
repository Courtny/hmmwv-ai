import Link from "next/link";
import { models, modelPath, poster, posterAlt, MODELS_PATH, platesOf } from "@/lib/models";
import { pageMeta, JsonLd, breadcrumbLd, abs } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Humvee 3D parts models: exploded and cutaway views",
  description: "Humvee (HMMWV) in 3D: an engine bay map, and assemblies to take apart: geared hub, differential, half shaft, brakes, suspension, steering and wheel, with part numbers.",
  path: MODELS_PATH,
});

export default function Models() {
  const list = { "@type": "ItemList", itemListElement: models.map((m, i) => ({ "@type": "ListItem", position: i + 1, url: abs(modelPath(m)), name: m.title })) };
  return (
    <div className="wrap">
      <JsonLd data={[list, breadcrumbLd([["Home", "/"], ["3D models", MODELS_PATH]])]} />
      <section className="sec">
        <div className="kicker">{models.length} models</div>
        <h1>3D models</h1>
        <p className="lede">See where the parts are and how they go together. Start with the engine bay map, then take each assembly apart in the order the Army manuals give, cut it in half, and tap any part for its number.</p>
        <div className="grid mdl-grid">
          {models.map((m) => (
            <Link key={m.slug} href={modelPath(m)} className="card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poster(m)} alt={posterAlt(m)} width={1200} height={900} loading="lazy" />
              <strong>{m.title}</strong>
              <span>{m.fits}</span>
              <span className="mono">{m.parts.length} items · {m.layers ? `${platesOf(m).length} figures` : platesOf(m).map((p) => `figure ${p.id}`).join(", ")}</span>
            </Link>
          ))}
        </div>
        <p className="mono" style={{ margin: 0, maxWidth: "80ch" }}>Illustrations by hmmwv.ai, not to scale. Most shapes and sizes are estimated from the parts plates. Do not measure or make parts from them.</p>
      </section>
    </div>
  );
}
