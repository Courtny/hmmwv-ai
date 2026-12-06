/** Operating system, browser and known crawlers from the User-Agent. */

export function os(ua: string) {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux|X11/.test(ua)) return "Linux";
  return "Unknown";
}

export function browser(ua: string) {
  if (/Edg\//.test(ua)) return "Edge";
  if (/Electron\//.test(ua)) return "Electron";
  if (/Firefox\/|FxiOS\//.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Browser";
}

const READ = "reading for someone";
const SEARCH = "crawling for search";

export type Service = { name: string; org: string | null; host: string | null; action: string };

/** [test, name, org, favicon host, action] */
const CRAWLERS: [RegExp, string, string | null, string | null, string][] = [
  [/ChatGPT-User|GPTBot|OAI-SearchBot/, "ChatGPT", "OpenAI", "chatgpt.com", READ],
  [/ClaudeBot|Claude-User|Anthropic/, "Claude", "Anthropic", "claude.ai", READ],
  [/PerplexityBot/, "Perplexity", null, "perplexity.ai", READ],
  [/Amazonbot/, "Amazon Search", null, "amazon.com", SEARCH],
  [/meta-externalagent|Meta-WebIndexer|FacebookBot/, "Meta Web Indexer", null, "meta.com", "indexing for AI search"],
  [/facebookexternalhit|Facebot/, "Facebook", "Meta", "facebook.com", READ],
  [/Twitterbot/, "X", null, "x.com", READ],
  [/Slackbot/, "Slack", null, "slack.com", READ],
  [/LinkedInBot/, "LinkedIn", null, "linkedin.com", READ],
  [/WhatsApp/, "WhatsApp", null, "whatsapp.com", READ],
  [/Discordbot/, "Discord", null, "discord.com", READ],
  [/Googlebot|Google-Extended|Storebot-Google/, "Google", null, "google.com", SEARCH],
  [/bingbot/, "Bing", "Microsoft", "bing.com", SEARCH],
  [/Applebot/, "Apple", null, "apple.com", SEARCH],
  [/curl|wget|python-requests|Go-http-client|libwww-perl|HTTPClient|axios|node-fetch|undici/i, "curl", null, null, "fetching"],
];

/** A known service, or null for a person. */
export function service(ua: string): Service | null {
  for (const [test, name, org, host, action] of CRAWLERS) if (test.test(ua)) return { name, org, host, action };
  if (/bot|crawler|spider|indexer/i.test(ua)) return { name: "Generic Bot", org: null, host: null, action: "crawling" };
  if (/Microsoft/.test(ua) && !/Edg\/|Chrome\//.test(ua))
    return { name: "Undeclared automation", org: "Microsoft Corporation", host: "microsoft.com", action: "automating" };
  return null;
}
