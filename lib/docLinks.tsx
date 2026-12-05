import { manuals, manualPath } from "./manuals";
import { linkWith, type DocIndex } from "./docLinkCore";

/** Every manual on the site, by number, for linkWith. */
export const docIndex: DocIndex = Object.fromEntries(
  manuals.map((m) => [m.number.toUpperCase(), { id: m.id, path: manualPath(m), title: `${m.number}: ${m.title}, ${m.subject}` }]),
);

/** Server-side: text with each manual it names linked (lib/docLinkCore.tsx). */
export const linkDocs = (text: string, self?: string) => linkWith(docIndex, text, self);
