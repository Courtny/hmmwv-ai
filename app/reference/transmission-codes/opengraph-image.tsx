import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: 4L80-E transmission codes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "Reference", title: "4L80-E transmission codes", subtitle: "Every Humvee trouble code from 21 to 87, and how to flash them.", footer: "hmmwv.ai/reference/transmission-codes/" });
}
export const dynamic = "force-static";
