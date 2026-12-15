import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: Search";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "hmmwv.ai", title: "Search", subtitle: "Humvee manuals, parts lists, wire numbers, transmission codes and variants.", footer: "hmmwv.ai/search/" });
}
export const dynamic = "force-static";
