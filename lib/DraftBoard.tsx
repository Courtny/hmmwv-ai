"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/** The home hero's drafting board: crosshairs and coordinates that follow the pointer. */
export function DraftBoard({ children }: { children: ReactNode }) {
  const [at, setAt] = useState({ x: 0, y: 0 });
  return (
    <section className="board" onPointerMove={(e) => {
      const r = e.currentTarget.getBoundingClientRect();
      setAt({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) });
    }}>
      {children}
      <div className="cross" aria-hidden="true" style={{ "--x": `${at.x}px`, "--y": `${at.y}px` } as CSSProperties}>
        <i className="h" /><i className="v" /><output>{`X:${at.x}PX\nY:${at.y}PX`}</output>
      </div>
    </section>
  );
}
