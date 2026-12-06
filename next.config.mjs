/**
 * One Next.js app: reference pages are prebuilt at build time and served from the CDN;
 * server routes (visitor presence now, accounts, forum and MCP later) run beside them.
 */
export default {
  images: { unoptimized: true },
  trailingSlash: true,
  // Pages link images by descriptive names ("<what it shows>--<id>.webp", lib/imageNames.ts);
  // the files keep their ID names.
  rewrites: async () => [{ source: "/:dir*/:name([a-z0-9-]+?)--:id.webp", destination: "/:dir*/:id.webp" }],
};
