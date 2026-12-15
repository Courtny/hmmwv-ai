import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: DCA pinout";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "Reference", title: "DCA pinout", subtitle: "Which wire lands on which pin of the round diagnostic connector in front of the shifter.", footer: "hmmwv.ai/reference/dca-pinout/" });
}
export const dynamic = "force-static";
