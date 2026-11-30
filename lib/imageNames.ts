/**
 * Public file names that say what an image shows, for image search:
 * "images/p009-img01.webp" -> "images/humvee-despite-having-two-wheels--p009-img01.webp".
 * The ID stays at the end. Source files keep their ID names; scripts/image-names.mjs publishes
 * the descriptive copies after a build, and next.config.mjs maps them back under `next dev`.
 */
const MAX = 80;

export function slugWords(...parts: (string | null | undefined)[]) {
  const words = parts
    .filter(Boolean)
    .join(" ")
    .replace(/&(?=P\b)/g, "") // "13&P" reads as "13p"
    .replace(/\(\s*(cont[’']?d|serial numbers?[^)]*)\)/gi, " ")
    .normalize("NFKD")
    .replace(/[̀-ͯ’']/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let out = "";
  for (const w of words) {
    if (out && out.length + w.length + 1 > MAX) break;
    out = out ? `${out}-${w}` : w;
  }
  // Do not end on a joining word.
  return out.replace(/(-(a|an|and|at|by|for|from|in|of|on|or|the|to|with))+$/, "");
}

export function namedImage(path: string, ...parts: (string | null | undefined)[]) {
  const slug = slugWords(...parts);
  return slug ? path.replace(/([^/]+)\.webp$/, `${slug}--$1.webp`) : path;
}
