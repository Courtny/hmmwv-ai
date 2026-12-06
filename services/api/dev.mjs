/**
 * Local development: serves the presence API and proxies everything else to the site,
 * so the widget and the API share one origin as they do on hmmwv.ai.
 *   node dev.mjs                 site at SITE (default http://localhost:3001), served on PORT (default 3002)
 * Without Redis env vars the live list is in memory and the log is written to visits/ at the repo root.
 */
import http from "node:http";
import { Readable } from "node:stream";
import { presence, weekly } from "./lib/presence.js";

const PORT = Number(process.env.PORT || 3002);
const SITE = process.env.SITE || "http://localhost:3001";

const routes = { "/api/presence/": presence, "/api/presence": presence, "/api/cron/weekly/": weekly, "/api/cron/weekly": weekly };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  const handler = routes[url.pathname];
  let response;
  try {
    if (handler) {
      if (!headers.has("x-forwarded-for")) headers.set("x-forwarded-for", req.socket.remoteAddress || "");
      const body = req.method === "GET" || req.method === "HEAD" ? undefined : Readable.toWeb(req);
      response = await handler(new Request(url, { method: req.method, headers, body, duplex: "half" }));
    } else {
      headers.delete("host");
      response = await fetch(new URL(url.pathname + url.search, SITE), { headers, redirect: "manual" });
    }
  } catch (e) {
    response = new Response(`dev server: ${e.message}`, { status: 502 });
  }
  const out = {};
  response.headers.forEach((v, k) => { if (!["content-encoding", "content-length", "transfer-encoding"].includes(k)) out[k] = v; });
  res.writeHead(response.status, out);
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(PORT, () => console.log(`presence dev server on http://localhost:${PORT}, site from ${SITE}`));
