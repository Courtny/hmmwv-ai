import { card, OG_SIZE } from "@/lib/og";
import { models, modelBySlug, modelPath } from "@/lib/models";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Humvee 3D parts model";
export const generateStaticParams = () => models.map((m) => ({ slug: m.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const m = modelBySlug((await params).slug)!;
  return card({ kicker: "3D model", title: m.title, subtitle: `Take it apart, cut it in half, and look up its ${m.parts.length} parts.`, footer: `hmmwv.ai${modelPath(m)}` });
}
