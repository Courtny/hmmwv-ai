// Serves pages saved by "Save for offline" (lib/offline.ts) when there is no signal. Registered
// only once someone saves a manual; everyone else browses without it. It never saves anything on
// its own. Cache names start with "hmmwv:".
//
// With signal, pages come from the network. If a saved page takes longer than WAIT to answer,
// the saved copy is shown, so one bar of signal does not mean a blank screen.
const WAIT = 4000;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/** A saved copy by path. Pages are kept with a trailing slash; some section links come without one. */
async function saved(path) {
  const r = (await caches.match(path)) ?? (path.endsWith("/") ? undefined : await caches.match(`${path}/`));
  if (!r || !r.headers.has("x-packed")) return r;
  return new Response(r.body.pipeThrough(new DecompressionStream("gzip")), { headers: { "content-type": r.headers.get("content-type") } });
}

const late = () => new Promise((_, no) => setTimeout(() => no(new Error("slow")), WAIT));

async function page(req, path) {
  const copy = await saved(path);
  try { return await (copy ? Promise.race([fetch(req), late()]) : fetch(req)); } catch {
    if (copy) return copy;
    return (await saved("/offline/")) ? Response.redirect(`/offline/?missing=${encodeURIComponent(path)}`, 302) : Response.error();
  }
}

/** Next changes pages in place by fetching "<page>/index.txt", or "<page>.txt" when the address has no trailing slash. */
const isData = (path) => path.endsWith("/index.txt") || (path.startsWith("/manuals/") && path.endsWith(".txt"));
const pageOf = (path) => path.replace(/(\/index)?\.txt$/, "/");

/** Failing that fetch makes Next open the page in full, which is saved. */
async function inPlace(req, path) {
  const copy = await saved(pageOf(path));
  return copy ? Promise.race([fetch(req), late()]).catch(() => Response.error()) : fetch(req);
}

self.addEventListener("fetch", (e) => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || req.headers.has("x-offline-save")) return;
  const path = decodeURI(url.pathname);
  if (req.mode === "navigate") {
    // Next then opens the .txt address itself, so send it to the page.
    if (isData(path)) e.respondWith(Response.redirect(encodeURI(pageOf(path)), 302));
    else if (!/\.(pdf|webp|png|svg|json|txt|xml)$/.test(path)) e.respondWith(page(req, path));
    else e.respondWith(fetch(req).catch(async () => (await saved(path)) ?? page(req, path)));
  } else if (isData(path)) e.respondWith(inPlace(req, path));
  // Names that change with the content, and figures: the saved copy first.
  else if (/^\/(_next\/static|images|thumbs|diagrams|manuals|pagefind\/(index|fragment))\//.test(path)) e.respondWith(saved(path).then((r) => r ?? fetch(req)));
  else if (/^\/(pagefind\/|icon|favicon)/.test(path)) e.respondWith(fetch(req).catch(async () => (await saved(path)) ?? Response.error()));
});
