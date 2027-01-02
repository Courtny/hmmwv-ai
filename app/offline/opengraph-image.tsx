import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: Manuals with no signal";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "Offline", title: "Manuals with no signal", subtitle: "Save Humvee technical manuals on your phone. Read, search and zoom them anywhere.", footer: "hmmwv.ai/offline/" });
}
export const dynamic = "force-static";
