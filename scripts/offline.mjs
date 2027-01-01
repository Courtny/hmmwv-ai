// Runs last in `npm postbuild`. Writes the file lists that "Save for offline" works from
// (lib/offline.ts) into out/offline: index.json (every set with its size and version, plus the
// script, style and font files all pages share) and one <set>.json per manual and for "core",
// the search index and quick reference pages.
//
// A set's version comes from page content and image bytes, never from the script file names in the
// HTML, so a code-only deploy does not tell people their manuals are out of date.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const OUT = "out";
/** Pages saved with the first manual. Variants, photos and spec tables stay online only. */
const CORE = ["/", "/manuals/", "/offline/", "/search/", "/troubleshooting/", "/reference/", "/glossary/"];

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const urlOf = (f) => f.slice(OUT.length);
const hash = (...xs) => { const h = createHash("sha256"); for (const x of xs) h.update(x); return h.digest("hex").slice(0, 12); };
const pagesUnder = (path, deep = true) => {
  const dir = join(OUT, path);
  return (deep ? walk(dir) : [join(dir, "index.html")]).filter((f) => f.endsWith("/index.html")).map((f) => urlOf(f).replace(/index\.html$/, "")).sort();
};
const read = (url) => readFileSync(join(OUT, url));
/** Bytes sent and bytes stored: pages and drawings are compressed (lib/offline.ts does the same on the device). */
const sizeOf = (url, body) => (/(\/|\.(svg|js|css|json))$/.test(url) ? gzipSync(body, { level: 6 }).length : body.length);

/** Search result files by the page they describe. */
const fragments = new Map();
for (const f of walk(join(OUT, "pagefind/fragment"))) {
  const text = gunzipSync(readFileSync(f)).toString("utf8");
  fragments.set(JSON.parse(text.slice(text.indexOf("{"))).url, urlOf(f));
}

/** Images a page shows, and the scans its transcribed tables link to. Full-size originals of redrawn plates are left out. */
const imagesOf = (html) => [
  ...[...html.matchAll(/<img\b[^>]*?\ssrc="(\/[^"?#]+)"/g)].map((m) => m[1]),
  ...[...html.matchAll(/href="(\/[^"?#]*\/tables\/[^"?#]+\.webp)"/g)].map((m) => m[1]),
];

const makeSet = (id, pages, extra = []) => {
  const files = new Map(), missing = [];
  const add = (url, mark) => {
    if (files.has(url)) return;
    if (!url.endsWith("/") && !existsSync(join(OUT, url))) { missing.push(url); return; }
    const body = url.endsWith("/") ? read(`${url}index.html`) : read(url);
    files.set(url, [url, sizeOf(url, body), mark ?? hash(body)]);
  };
  for (const url of pages) {
    const html = read(`${url}index.html`).toString("utf8");
    add(url, hash(html.slice(html.indexOf("<main"), html.lastIndexOf("</main>"))));
    for (const src of imagesOf(html)) add(src);
    if (fragments.has(url)) add(fragments.get(url));
  }
  for (const url of extra) add(url);
  if (missing.length) { console.error(`offline: ${id} links to missing files:`, missing.slice(0, 10)); process.exit(1); }
  const list = [...files.values()];
  return { id, version: hash(list.map((f) => `${f[0]} ${f[2]}`).sort().join("\n")), bytes: list.reduce((n, f) => n + f[1], 0), pages: pages.length, files: list };
};

const index = walk(join(OUT, "pagefind")).map(urlOf).filter((u) => /\.(pf_index|pf_meta|pagefind)$|\/pagefind(-entry\.json|\.js|-worker\.js)$/.test(u));
// The footer photograph is drawn by script, so it is not in any page's <img> tags.
const wash = [...new Set(read("/index.html").toString("utf8").match(/\/images\/[a-z0-9-]+--p009-img01\.webp/g) ?? [])];
const core = makeSet("core", CORE.flatMap((p) => pagesUnder(p, p !== "/" && p !== "/manuals/")), [...index, ...wash]);
const ids = readdirSync(join(OUT, "manuals")).filter((f) => existsSync(join(OUT, "manuals", f, "index.html"))).sort();
const sets = [core, ...ids.map((id) => makeSet(id, pagesUnder(`/manuals/${id}/`)))];

// Everything in _next/static except the per-build manifests, which these pages never ask for.
const assets = [...walk(join(OUT, "_next/static")), join(OUT, "icon.png"), join(OUT, "favicon.ico")].map(urlOf).filter((u) => !/_(buildManifest|ssgManifest)\.js$/.test(u)).sort();
const shared = assets.map((u) => { const b = read(u); return [u, sizeOf(u, b), hash(b)]; });
const build = hash(shared.map((f) => `${f[0]} ${f[2]}`).join("\n"));

mkdirSync(join(OUT, "offline"), { recursive: true });
for (const s of sets) writeFileSync(join(OUT, "offline", `${s.id}.json`), JSON.stringify({ ...s, build }));
writeFileSync(join(OUT, "offline/index.json"), JSON.stringify({ build, assets: shared, assetBytes: shared.reduce((n, f) => n + f[1], 0), sets: Object.fromEntries(sets.map((s) => [s.id, { version: s.version, bytes: s.bytes, pages: s.pages }])) }));
const mb = (n) => (n / 1e6).toFixed(1);
console.log(`offline: ${sets.length} sets, ${sets.map((s) => `${s.id} ${mb(s.bytes)} MB (${s.files.length} files)`).join(", ")}; shared files ${mb(shared.reduce((n, f) => n + f[1], 0))} MB.`);
