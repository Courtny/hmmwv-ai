import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: Humvee wire numbers";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "Reference", title: "Humvee wire numbers", subtitle: "Where each wire runs, what it does and when it has power.", footer: "hmmwv.ai/reference/wires/" });
}
export const dynamic = "force-static";
