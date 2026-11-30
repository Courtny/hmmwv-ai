"use client";

import { useState, type PointerEvent } from "react";

const word = { x: 500, y: 206, textAnchor: "middle" as const, textLength: 970, lengthAdjust: "spacingAndGlyphs" as const };

/**
 * The outlined footer wordmark. Under the pointer a photograph washes in behind and into the letters,
 * spreading with a ragged edge from where the pointer came in. A tap does the same on touch screens.
 */
export function FooterWord({ src, alt, credit }: { src: string; alt: string; credit: string }) {
  const [on, setOn] = useState(false);
  const [at, setAt] = useState({ x: 500, y: 115 });
  const [armed, setArmed] = useState(false); // the photo is fetched on first use

  /** Pointer position in viewBox units. */
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 230 };
  };
  const show = (e: PointerEvent<SVGSVGElement>) => { setArmed(true); setAt(point(e)); setOn(true); };

  return (
    <div className={`word${on ? " washed" : ""}`}>
      <svg viewBox="0 0 1000 230" role="img" aria-label={on ? `HMMWV. ${alt}` : "HMMWV"}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") show(e); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") { setAt(point(e)); setOn(false); } }}
        onPointerUp={(e) => { if (e.pointerType !== "mouse") { if (on) setOn(false); else show(e); } }}>
        <defs>
          <clipPath id="word-letters"><text {...word}>HMMWV</text></clipPath>
          <filter id="word-torn" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1200" height="430">
            <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="90" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <mask id="word-wash" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="230">
            <g filter="url(#word-torn)">
              <g transform={`translate(${at.x} ${at.y})`}><circle className="blot" r="1150" fill="#fff" /></g>
            </g>
          </mask>
        </defs>
        <rect className="catch" width="1000" height="230" />
        {armed && (
          <g mask="url(#word-wash)">
            {/* A pale print across the band keeps the vehicle readable; the letters carry it at full strength. */}
            <image className="pale" href={src} width="1000" height="230" preserveAspectRatio="xMidYMid slice" />
            <image href={src} width="1000" height="230" preserveAspectRatio="xMidYMid slice" clipPath="url(#word-letters)" />
          </g>
        )}
        <text className="outline" {...word}>HMMWV</text>
      </svg>
      <p className="word-credit" aria-hidden={!on}>{credit}</p>
    </div>
  );
}
