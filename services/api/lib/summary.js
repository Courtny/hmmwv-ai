/** The rolling 7-day summary, and the two visit files built from rows. */

const DAY = 86400000;

const top = (rows, key) => {
  const counts = new Map();
  for (const r of rows) { const k = key(r); if (k) counts.set(k, (counts.get(k) || 0) + 1); }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([name, count]) => ({ name, count }));
};

const day = (t) => new Date(t).toISOString().slice(0, 10);

export function summarize(rows, now = Date.now()) {
  const recent = rows.filter((r) => r.t > now - 7 * DAY);
  const people = recent.filter((r) => !r.service);
  return {
    from: day(now - 7 * DAY),
    to: day(now),
    views: recent.length,
    people: new Set(people.map((r) => r.who)).size,
    crawlers: recent.length - people.length,
    pages: top(recent, (r) => r.path),
    referrers: top(recent, (r) => r.referrer),
    countries: top(recent, (r) => r.country),
    services: top(recent, (r) => r.service),
  };
}

const list = (title, items) =>
  [title, ...(items.length ? items.map((i) => `  ${i.count}  ${i.name}`) : ["  none"])].join("\n");

const stamp = (t) => new Date(t).toISOString().slice(0, 16).replace("T", " ");

export function markdown(summary, rows) {
  const recent = [...rows].sort((a, b) => b.t - a.t).slice(0, 40).map((r) =>
    `- ${stamp(r.t)}  ${r.path}  ${r.referrer || "direct"}  ${r.city || r.country ? [r.city, r.country].filter(Boolean).join(", ") : "unknown"}  ${r.service || "person"}`);
  return [
    `Visits ${summary.from} to ${summary.to}`,
    `${summary.views} page views`,
    `${summary.people} people`,
    `${summary.crawlers} crawler views`,
    "",
    list("Pages", summary.pages),
    "",
    list("Referrers", summary.referrers),
    "",
    list("Countries", summary.countries),
    "",
    // Heartbeats only come from browsers that run scripts, so most crawlers never show up here.
    list("Crawlers (script-running only)", summary.services),
    "",
    "## Recent",
    ...(recent.length ? recent : ["none"]),
    "",
  ].join("\n");
}

/** Rows kept in the files: the last 10 days, at most 400, oldest first. */
export function retained(rows, now = Date.now()) {
  return rows.filter((r) => r.t > now - 10 * DAY).sort((a, b) => a.t - b.t).slice(-400);
}

export function files(rows, now = Date.now()) {
  const kept = retained(rows, now);
  const summary = summarize(kept, now);
  return {
    summary,
    json: JSON.stringify({ updatedAt: new Date(now).toISOString(), summary, visits: kept }, null, 2) + "\n",
    md: markdown(summary, kept),
  };
}
