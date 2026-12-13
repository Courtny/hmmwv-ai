import type { ReactNode } from "react";
import type { CalloutKind } from "./callouts";

const LABEL: Record<CalloutKind, string> = { danger: "Warning", caution: "Caution", conflict: "Conflicts with other sources", note: "Note" };

/** A hand-written callout. See lib/callouts.ts for what each kind means. */
export function Callout({ kind, title, children }: { kind: CalloutKind; title?: string; children: ReactNode }) {
  return (
    <aside className={`callout ${kind}`} role="note">
      <strong>{title ?? LABEL[kind]}</strong>
      {children}
    </aside>
  );
}
