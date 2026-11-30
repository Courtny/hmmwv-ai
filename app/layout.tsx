import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist_Mono, Inter_Tight } from "next/font/google";
import { SITE_URL, SITE_NAME, JsonLd, abs } from "@/lib/seo";

const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-mono", display: "swap" });

const DESCRIPTION = "Humvee (HMMWV) reference: every factory variant with engine, dimensions and performance data, plus credited photos and spec tables.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Humvee (HMMWV) Variants, Specs and Photos", template: "%s | hmmwv.ai" },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};
export const viewport: Viewport = { themeColor: "#F4F4EE" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <JsonLd data={{ "@type": "WebSite", "@id": abs("/#website"), url: abs("/"), name: SITE_NAME, description: DESCRIPTION, inLanguage: "en" }} />
        <a href="#main" className="skip">Skip to content</a>
        <div className="frame">
          <header className="top"><div className="bar">
            <Link href="/" className="brand"><i className="mark" aria-hidden="true" />Humvee Reference</Link>
            <nav aria-label="Main"><Link href="/variants/">Variants</Link><Link href="/photos/">Photos</Link><Link href="/tables/">Tables</Link><Link href="/manuals/">Technical Manuals</Link></nav>
          </div></header>
          <main id="main">{children}</main>
          <footer className="foot">
            <div className="word" aria-hidden="true">
              <svg viewBox="0 0 1000 230"><text x="500" y="206" textAnchor="middle" textLength="970" lengthAdjust="spacingAndGlyphs">HMMWV</text></svg>
            </div>
            <div className="legal"><span>This site compiled and maintained by Courtny Heavy Industries with credits printed under every image.</span><span>hmmwv.ai</span></div>
          </footer>
        </div>
      </body>
    </html>
  );
}
