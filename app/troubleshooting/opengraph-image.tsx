import { card, OG_SIZE } from "@/lib/og";

export const alt = "hmmwv.ai: Humvee electrical troubleshooting";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return card({ kicker: "Troubleshooting", title: "Humvee electrical troubleshooting", subtitle: "Start from what the truck is doing, then follow the manual one check at a time.", footer: "hmmwv.ai/troubleshooting/" });
}
export const dynamic = "force-static";
