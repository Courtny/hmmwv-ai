import { card, OG_SIZE } from "@/lib/og";
import { SYMPTOMS, symptomPath } from "@/lib/symptoms";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Humvee troubleshooting checks";
export const generateStaticParams = () => SYMPTOMS.map((s) => ({ slug: s.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = SYMPTOMS.find((x) => x.slug === slug)!;
  return card({ kicker: "Humvee troubleshooting", title: s.title, subtitle: `${s.steps.length} checks from the Army manual, one at a time, with what to do for yes and for no.`, footer: `hmmwv.ai${symptomPath(s)}` });
}
export const dynamic = "force-static";
