import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist_Mono, Inter_Tight } from "next/font/google";
import { SITE_URL, SITE_NAME, JsonLd, abs } from "@/lib/seo";
import { FooterWord } from "@/lib/FooterWord";
import { Logo } from "@/lib/Logo";
import { photoById } from "@/lib/data";
import { Analytics } from "@vercel/analytics/next";

const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-mono", display: "swap" });

const DESCRIPTION = "Humvee (HMMWV) reference: every factory variant with engine, dimensions and performance data, plus credited photos and spec tables.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Humvee (HMMWV) Variants, Specs and Photos", template: "%s | hmmwv.ai" },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};
export const viewport: Viewport = { themeColor: "#F4F4EE" };

/** The photograph that washes into the footer wordmark. */
const wash = photoById("p009-img01")!;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <JsonLd data={{ "@type": "WebSite", "@id": abs("/#website"), url: abs("/"), name: SITE_NAME, alternateName: ["Humvee Reference", "HMMWV.ai"], description: DESCRIPTION, inLanguage: "en" }} />
        <a href="#main" className="skip">Skip to content</a>
        <div className="frame">
          <header className="top"><div className="bar">
            <Link href="/" className="brand"><Logo className="mark" />Humvee Reference</Link>
            <nav aria-label="Main"><Link href="/variants/">Variants</Link><Link href="/photos/">Photos</Link><Link href="/tables/">Tables</Link><Link href="/manuals/">Technical Manuals</Link><Link href="/troubleshooting/">Troubleshooting</Link><Link href="/glossary/">Glossary</Link><Link href="/search/" className="find">Search</Link></nav>
          </div></header>
          <main id="main">{children}</main>
          <footer className="foot">
            <FooterWord src={`/${wash.image}`} alt={wash.alt} credit={`Photo: ${wash.credit} · page ${wash.page} · ${wash.id}`} />
            <div className="legal"><span>This site compiled and maintained by Courtny Heavy Industries with credits printed under every image.</span><span><Link href="/offline/">Use it offline</Link></span><span>hmmwv.ai</span></div>
          </footer>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
