// Runs after `next build`. Builds the full-text index for /search/ into out/pagefind with Pagefind:
// a static index in small pieces, so a search downloads only what it needs. Pages marked noindex
// (draft procedures, diagram windows, 404) stay out.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import * as pagefind from "pagefind";

const OUT = "out";
const walk = (d) => readdirSync(d).flatMap((f) => { if (f === "_next" || f === "pagefind") return []; const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const fail = (errors) => { if (errors?.length) { console.error("search-index:", errors); process.exit(1); } };

/** What a page is, shown beside each result. */
const kind = (url) =>
  url.startsWith("/troubleshooting/") ? "Troubleshooting"
    : url.startsWith("/reference/") ? "Reference"
    : url.startsWith("/variants/") ? "Variant"
    : url.startsWith("/photos/") ? "Photo"
    : url.startsWith("/tables/") ? "Table"
    : url.startsWith("/glossary/") ? "Glossary"
    : /\/procedures\//.test(url) ? "Procedure"
    : url.startsWith("/manuals/") ? (url.split("/")[2] ?? "").toUpperCase().replace(/^(T[MB])-/, "$1 ") || "Manuals" : "Page";

const { index, errors } = await pagefind.createIndex({ rootSelector: "main" });
fail(errors);
let n = 0;
for (const f of walk(OUT).filter((p) => p.endsWith("index.html"))) {
  const html = readFileSync(f, "utf8");
  const url = "/" + relative(OUT, f).replace(/index\.html$/, "");
  if (url === "/search/" || url === "/offline/" || /<meta name="robots" content="noindex/.test(html)) continue;
  // The breadcrumb and pager repeat other pages' titles.
  const content = html.replace("<main", `<main data-pagefind-meta="kind:${kind(url)}"`).replace(/<nav /g, "<nav data-pagefind-ignore ");
  fail((await index.addHTMLFile({ url, content })).errors);
  n++;
}
fail((await index.writeFiles({ outputPath: join(OUT, "pagefind") })).errors);
await pagefind.close();
console.log(`search-index: ${n} pages indexed.`);
