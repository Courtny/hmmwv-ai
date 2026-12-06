/** Validation of what the browser reports, and what the server reads from headers. */

const SITE_HOSTS = new Set(["hmmwv.ai", "www.hmmwv.ai"]);

export function cleanPath(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const path = input.split(/[?#]/)[0];
  if (!path.startsWith("/") || path.includes("//") || path.includes("..")) return null;
  if (!/^\/[A-Za-z0-9/_-]{0,160}$/.test(path)) return null;
  return path;
}

export function cleanReferrer(input: unknown): string | null {
  if (typeof input !== "string" || !input) return null;
  const host = input.trim().toLowerCase();
  if (host.length > 253 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return null;
  if (host === "localhost" || host === "127.0.0.1" || SITE_HOSTS.has(host) || host.endsWith(".vercel.app")) return null;
  if (process.env.SITE_HOST && host === process.env.SITE_HOST.toLowerCase()) return null;
  return host;
}

/** Inspecting the widget is not a visit: such reports are dropped, not saved. */
export const isWidgetLook = (a: unknown) => typeof a === "string" && /^Looked at .+ in the facepile$/.test(a);

export function cleanActivity(input: unknown): string {
  if (typeof input !== "string") return "Pageview";
  if (input === "Pageview") return input;
  const scroll = /^Max scroll (\d{1,3})%$/.exec(input);
  if (scroll && Number(scroll[1]) <= 100) return input;
  if (/^Clicked [A-Za-z0-9 .,'’:+#-]{1,40}$/.test(input)) return input;
  return "Pageview";
}

export function cleanCity(raw: string | null): string | null {
  if (!raw) return null;
  let city = raw;
  try { city = decodeURIComponent(raw); } catch { /* keep as sent */ }
  city = city.replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 80);
  return city || null;
}

export function geo(headers: Headers) {
  const code = (headers.get("x-vercel-ip-country") || "").toUpperCase();
  const countryCode = /^[A-Z]{2}$/.test(code) ? code : null;
  let country = null;
  if (countryCode) {
    try { country = new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode) || null; } catch { country = null; }
  }
  return { city: cleanCity(headers.get("x-vercel-ip-city")), country, countryCode };
}

export function clientIp(headers: Headers): string | null {
  const first = (headers.get("x-forwarded-for") || "").split(",")[0].trim();
  if (/^[0-9a-fA-F:.]{2,45}$/.test(first)) return first;
  const real = (headers.get("x-real-ip") || "").trim();
  return /^[0-9a-fA-F:.]{2,45}$/.test(real) ? real : null;
}
