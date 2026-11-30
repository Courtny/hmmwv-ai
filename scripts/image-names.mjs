// Runs after `next build`. Pages link images by descriptive names ("<words>--<id>.webp", see
// lib/imageNames.ts); this publishes each one beside its ID-named source in /out. Hard links, so
// they take no extra disk space, and the ID-named URLs keep working.
import { copyFileSync, existsSync, linkSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
// Only whole root-relative or site URLs: Next splits long strings across script chunks, which can
// leave the tail of a path ("tables/...") standing alone.
const REF = /(?<=(?:["'(=\s]|\.ai)\/)(?:images|thumbs|tables|manuals\/[a-z0-9.-]+(?:\/(?:images|thumbs|tables))?)\/[a-z0-9-]+--[A-Za-z0-9_.-]+?\.webp/g;

const wanted = new Set();
for (const f of walk(OUT)) if (/\.(html|txt|xml|json|js)$/.test(f)) for (const m of readFileSync(f, "utf8").matchAll(REF)) wanted.add(m[0]);

let made = 0;
const missing = [];
for (const name of wanted) {
  const target = join(OUT, name), source = target.replace(/[^/]+--([^/]+)$/, "$1");
  if (!existsSync(source)) { missing.push(name); continue; }
  if (existsSync(target)) continue;
  try { linkSync(source, target); } catch { copyFileSync(source, target); }
  made++;
}
if (missing.length) { console.error(`image-names: no source for ${missing.length}:`, missing.slice(0, 10)); process.exit(1); }
console.log(`image-names: ${made} descriptive image names published (${wanted.size} referenced).`);
