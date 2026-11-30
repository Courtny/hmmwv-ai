import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Brand tokens, mirrored from app/globals.css. */
export const C = { ink: "#222220", muted: "#56564F", paper: "#F4F4EE", card: "#FAFAF6", line: "#CBCBC3", olive: "#4B5320", rust: "#B82A00", hot: "#FF3A06" };

/** A vermilion triangle, drawn as SVG because the image renderer has no clip-path. */
const Triangle = ({ size }: { size: number }) => (
  <svg width={size} height={size * 0.866} viewBox="0 0 100 86.6"><path d="M50 0L100 86.6H0Z" fill={C.hot} /></svg>
);

export const OG_SIZE = { width: 1200, height: 630 };

const font = (f: string) => readFileSync(join(process.cwd(), "assets/fonts", f));
type Font = { name: string; data: Buffer; weight: 400 | 500 | 600; style: "normal" };
let fonts: Font[] | undefined;
export const ogFonts = (): Font[] => (fonts ??= [
  { name: "Sans", data: font("inter-tight-latin-400-normal.woff"), weight: 400, style: "normal" },
  { name: "Sans", data: font("inter-tight-latin-500-normal.woff"), weight: 500, style: "normal" },
  { name: "Sans", data: font("inter-tight-latin-600-normal.woff"), weight: 600, style: "normal" },
  { name: "Mono", data: font("geist-mono-latin-500-normal.woff"), weight: 500, style: "normal" },
]);

/** The hmmwv.ai mark: a green square with an H and a vermilion triangle. */
export function Mark({ size }: { size: number }) {
  return (
    <div style={{ position: "relative", width: size, height: size, background: C.olive, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 0 }}>
      <div style={{ fontFamily: "Sans", fontWeight: 600, fontSize: size * 0.66, color: C.paper, lineHeight: 1 }}>H</div>
      <div style={{ position: "absolute", right: size * 0.06, top: size * 0.06, display: "flex" }}><Triangle size={size * 0.28} /></div>
    </div>
  );
}

export type Stat = { label: string; value: string };

/** Fit a headline to the card: shorter strings get bigger type. */
const headSize = (s: string) => (s.length <= 8 ? 180 : s.length <= 14 ? 112 : s.length <= 28 ? 80 : 58);

export function card({ kicker, title, subtitle, stats = [], footer = "", titleSize }: { kicker: string; title: string; subtitle?: string; stats?: Stat[]; footer?: string; titleSize?: number }) {
  return new ImageResponse(
    (
      <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, fontFamily: "Sans", color: C.ink }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, borderBottom: `2px solid ${C.line}`, padding: "22px 56px" }}>
          <Mark size={44} />
          <div style={{ fontWeight: 600, fontSize: 30, letterSpacing: -0.5, color: C.ink, textTransform: "uppercase" }}>hmmwv.ai</div>
          <div style={{ flex: 1 }} />
          <div style={{ fontFamily: "Mono", fontSize: 20, color: C.muted, letterSpacing: 3, textTransform: "uppercase" }}>Humvee reference</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "40px 56px 0", gap: 12 }}>
          <div style={{ fontFamily: "Mono", fontSize: 22, color: C.olive, letterSpacing: 3, textTransform: "uppercase" }}>{kicker}</div>
          <div style={{ fontWeight: 500, fontSize: titleSize ?? headSize(title), letterSpacing: -0.035 * (titleSize ?? headSize(title)), lineHeight: 0.98, textTransform: "uppercase" }}>{title}</div>
          {subtitle && <div style={{ fontSize: 30, color: C.muted, lineHeight: 1.3, maxWidth: 1040, display: "flex" }}>{subtitle}</div>}
        </div>
        {stats.length > 0 ? (
          <div style={{ display: "flex", gap: 16, padding: "0 56px 28px" }}>
            {stats.map((s) => (
              <div key={s.label} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4, background: C.card, border: `2px solid ${C.line}`, padding: "14px 20px" }}>
                <div style={{ fontFamily: "Mono", fontSize: 16, color: C.muted, letterSpacing: 2, textTransform: "uppercase" }}>{s.label}</div>
                <div style={{ fontSize: 26, fontWeight: 600 }}>{s.value}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", padding: "0 56px 28px", fontFamily: "Mono", fontSize: 20, color: C.muted }}>{footer}</div>
        )}
        <div style={{ display: "flex", height: 14, background: C.olive }}>
          <div style={{ width: 220, background: C.hot }} />
        </div>
        <div style={{ position: "absolute", right: 56, top: 120, display: "flex" }}><Triangle size={64} /></div>
      </div>
    ),
    { ...OG_SIZE, fonts: ogFonts() },
  );
}

export const icon = (size: number) => new ImageResponse(<Mark size={size} />, { width: size, height: size, fonts: ogFonts() });
