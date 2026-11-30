import { ImageResponse } from "next/og";
import { C, OG_SIZE, ogFonts, Mark } from "@/lib/og";
import { procedures, procedureBySlug, diagramSvg } from "@/lib/procedures";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Maintenance procedure with parts diagram";
export function generateStaticParams() { return procedures.map((p) => ({ manual: p.manualId, slug: p.slug })); }

export default async function Image({ params }: { params: Promise<{ manual: string; slug: string }> }) {
  const { manual, slug } = await params;
  const p = procedureBySlug(manual, slug)!;
  const svg = `data:image/svg+xml;base64,${Buffer.from(diagramSvg(p.diagrams[0].file, { ink: C.ink, bg: C.card })).toString("base64")}`;
  const [w, h] = p.diagrams[0].viewBox;
  // Fit inside the 1088 wide area under the title, which runs to three lines when long.
  const imgH = Math.min(p.title.length <= 70 ? 400 : 330, Math.round((1088 * h) / w)), imgW = Math.round((imgH * w) / h);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, fontFamily: "Sans", color: C.ink }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, borderBottom: `2px solid ${C.line}`, padding: "18px 56px" }}>
          <Mark size={40} />
          <div style={{ fontWeight: 600, fontSize: 28, letterSpacing: -0.5, textTransform: "uppercase" }}>hmmwv.ai</div>
          <div style={{ flex: 1 }} />
          <div style={{ fontFamily: "Mono", fontSize: 18, color: C.muted, letterSpacing: 3, textTransform: "uppercase" }}>{`${p.manual} · para. ${p.para}`}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "18px 56px 0" }}>
          <div style={{ fontWeight: 500, fontSize: p.title.length <= 34 ? 48 : 36, letterSpacing: -1, textTransform: "uppercase", lineHeight: 1.05 }}>{p.title}</div>
          <div style={{ fontFamily: "Mono", fontSize: 20, color: C.olive, letterSpacing: 2, textTransform: "uppercase" }}>{p.section}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svg} width={imgW} height={imgH} alt="" />
        </div>
        <div style={{ display: "flex", height: 14, background: C.olive }}><div style={{ width: 220, background: C.hot }} /></div>
      </div>
    ),
    { ...OG_SIZE, fonts: ogFonts() },
  );
}
