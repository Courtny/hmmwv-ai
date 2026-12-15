import Link from "next/link";
import { wireHref } from "./wires";

/** "Repair {54A}." with each braced wire number linked to its entry. */
export const wireText = (s: string) =>
  s.split(/(\{[^}]+\})/).map((t, i) => (t.startsWith("{") ? <Link key={i} href={wireHref(t.slice(1, -1))} className="wn">{t.slice(1, -1)}</Link> : t));
export const plainText = (s: string) => s.replace(/[{}]/g, "");
