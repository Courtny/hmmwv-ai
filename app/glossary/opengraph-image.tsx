import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: Humvee Glossary";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "hmmwv.ai", title: "Humvee Glossary", subtitle: "Makers, armor and programs around the Humvee.", footer: "hmmwv.ai/glossary/" });
}
export const dynamic = "force-static";
