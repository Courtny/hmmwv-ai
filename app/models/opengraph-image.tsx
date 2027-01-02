import { card, OG_SIZE } from "@/lib/og";

export const dynamic = "force-static";
export const alt = "hmmwv.ai: Humvee 3D models";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "3D models", title: "Humvee parts in 3D", subtitle: "Take assemblies apart, cut them in half, and look up each part.", footer: "hmmwv.ai/models/" });
}
