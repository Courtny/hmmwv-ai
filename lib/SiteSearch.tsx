"use client";
import { useEffect, useRef, useState } from "react";
import { savedResults, useOffline } from "./offline";

/** Pages people should reach first: wires, codes, symptoms and variants, matched on this device. */
export type Quick = { href: string; title: string; text: string; kind: string; keys: string };
type Hit = { url: string; title: string; kind: string; excerpt: string };
type Result = { id: string; data: () => Promise<{ url: string; excerpt: string; meta: Record<string, string> }> };
type Pagefind = {
  init: () => Promise<void>;
  debouncedSearch: (q: string, o?: object, ms?: number) => Promise<null | { results: Result[] }>;
};

const PAGE = 10;
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Words that say nothing about which page is wanted. */
const FILLER = new Set(["the", "a", "my", "is", "on", "of", "to", "and", "what", "does", "do", "for", "in", "it", "code", "wire", "humvee", "hmmwv", "how", "where"]);

function quickHits(items: Quick[], q: string) {
  const all = words(q), asked = all.filter((w) => !FILLER.has(w));
  if (!asked.length) return [];
  const wantsCode = all.includes("code"), wantsWire = all.includes("wire");
  return items
    .map((it) => {
      const keys = words(it.keys);
      if (!asked.every((w) => keys.some((k) => (/\d/.test(w) ? k === w : w.length < 3 ? k === w : k.startsWith(w))))) return null;
      const exact = it.title.toLowerCase().split(/[ :]/).some((t) => asked.includes(t)) ? 2 : 0;
      return { it, score: exact + (wantsCode && it.kind === "Trouble code" ? 3 : 0) + (wantsWire && it.kind === "Wire" ? 3 : 0) + (it.kind === "Troubleshooting" ? 1 : 0) };
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.it);
}

export function SiteSearch({ quick }: { quick: Quick[] }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<"idle" | "busy" | "done" | "off">("idle");
  const engine = useRef<Promise<Pagefind> | null>(null);
  const rest = useRef<Result[]>([]);
  const turn = useRef(0);
  const { online, saved } = useOffline();
  const offline = !online && Object.keys(saved).length > 0;

  const load = () => {
    if (!engine.current) {
      const path = "/pagefind/pagefind.js"; // made after the build by scripts/search-index.mjs, so not bundled
      engine.current = (import(/* webpackIgnore: true */ path) as Promise<Pagefind>).then(async (p) => { await p.init(); return p; });
      engine.current.catch(() => { engine.current = null; });
    }
    return engine.current;
  };
  const read = async (n: number): Promise<Hit[]> =>
    Promise.all(rest.current.splice(0, n).map(async (r) => { const d = await r.data(); return { url: d.url, title: d.meta.title ?? d.url, kind: d.meta.kind ?? "", excerpt: d.excerpt }; }));

  const run = async (text: string) => {
    setQ(text);
    const mine = ++turn.current, term = text.trim();
    window.history.replaceState(null, "", term ? `?q=${encodeURIComponent(term)}` : window.location.pathname);
    if (!term) { setHits([]); setTotal(0); setState("idle"); return; }
    setState("busy");
    try {
      const found = await (await load()).debouncedSearch(term, {}, 250);
      if (!found || mine !== turn.current) return;
      // Without signal, only pages saved on this device can be opened (lib/offline.ts).
      const openable = async () => { const ids = await savedResults(); return found.results.filter((r) => ids.has(r.id)); };
      let all = navigator.onLine ? found.results : await openable();
      rest.current = [...all];
      let first = await read(PAGE).catch(async () => { all = await openable(); rest.current = [...all]; return read(PAGE); }), count = all.length;
      if (mine !== turn.current) return;
      // For a word it has never seen, Pagefind falls back to its first letter or two. That is not a match.
      const asked = words(term), marks = first.flatMap((h) => [...h.excerpt.matchAll(/<mark>(.*?)<\/mark>/g)].flatMap((m) => words(m[1])));
      if (marks.length && !asked.some((w) => marks.some((m) => m.includes(w.slice(0, 4))))) { first = []; count = 0; rest.current = []; }
      setTotal(count); setHits(first); setState("done");
    } catch { if (mine === turn.current) setState("off"); }
  };
  // Opened from a link such as /search/?q=code+73
  useEffect(() => { const t = new URLSearchParams(window.location.search).get("q"); if (t) void run(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const more = async () => { const mine = turn.current, next = await read(PAGE); if (mine === turn.current) setHits((h) => [...h, ...next]); };

  // Variant pages are not saved.
  const top = quickHits(offline ? quick.filter((i) => i.kind !== "Variant") : quick, q);
  const status = state === "busy" ? "Searching" : state === "done" ? (total ? `${total} ${total === 1 ? "page" : "pages"}` : top.length ? "No other pages" : "Nothing found") : "";
  return (
    <>
      <form className="finder" role="search" action="/search/" onSubmit={(e) => { e.preventDefault(); void run(q); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <label htmlFor="site-q" className="mono">Search the manuals, parts, wires and variants</label>
        <input id="site-q" name="q" type="search" value={q} onFocus={() => void load().catch(() => {})} onChange={(e) => void run(e.target.value)} placeholder="code 73, 569B, glow plug torque" autoComplete="off" spellCheck={false} enterKeyHint="search" />
        <p className="mono" role="status">{status || " "}</p>
      </form>
      {offline && <p className="off-note">No signal. Searching what you have saved on this device.</p>}
      {top.length > 0 && (
        <section className="hits" aria-label="Best matches">
          <h2>Best matches</h2>
          {top.map((h) => <a key={h.href} className="hit" href={h.href}><span className="mono">{h.kind}</span><strong>{h.title}</strong><span>{h.text}</span></a>)}
        </section>
      )}
      {state === "off" && <p style={{ margin: 0, maxWidth: "65ch" }}>Full search did not load. Check your connection and try again. Best matches above still work.</p>}
      {state !== "idle" && hits.length > 0 && (
        <section className="hits" aria-label="All pages" aria-busy={state === "busy"}>
          <h2>All pages</h2>
          {/* Pagefind escapes the page text and adds only <mark>. */}
          {hits.map((h) => <a key={h.url} className="hit" href={h.url}><span className="mono">{h.kind}</span><strong>{h.title}</strong><span dangerouslySetInnerHTML={{ __html: h.excerpt }} /></a>)}
          {hits.length < total && <button type="button" className="more" onClick={() => void more()}>Show more</button>}
        </section>
      )}
      {state === "done" && !total && !top.length && <p style={{ margin: 0, maxWidth: "65ch" }}>Try fewer words, or a part, wire or paragraph number. The manuals use Army terms, so &quot;blinker&quot; is &quot;directional signal&quot; or &quot;turn signal&quot;.</p>}
    </>
  );
}
