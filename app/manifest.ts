import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/seo";

export const dynamic = "force-static";

/** Lets phones add the site to the Home Screen, which is where saved manuals last (lib/OfflineSave.tsx). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Humvee Reference", short_name: SITE_NAME, description: "Humvee technical manuals, troubleshooting and wiring, with or without signal.",
    id: "/", start_url: "/", scope: "/", display: "standalone", background_color: "#F4F4EE", theme_color: "#F4F4EE",
    icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
