import Link from "next/link";
import { calloutKind } from "./callouts";
import { chartPage, chartStepId, chartTarget, type ChartStep } from "./charts";
import { linkDocs } from "./docLinks";
import { namedImage } from "./imageNames";
import { credit, sectionPath, show, type Manual } from "./manuals";

const ALT = { chart: "troubleshooting flowchart", notes: "reference information facing the flowchart", scan: "diagram page" };

/** One page of a troubleshooting chart: the scan, then its text box by box (lib/charts.ts). */
export function ChartBlock({ m, pdf, printed, title }: { m: Manual; pdf: number; printed: string | null; title: string }) {
  const page = chartPage(m.id, pdf);
  if (!page) return null;
  const alt = `${title}: ${ALT[page.kind]}${printed ? `, page ${printed}` : ""}`;
  const image = `/${namedImage(page.scan.image, m.number, title, ALT[page.kind])}`;
  return (
    <>
      <figure className="tm-fig tm-scan">
        <a href={image}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={alt} width={page.scan.width} height={page.scan.height} loading="lazy" />
        </a>
        <figcaption><span className="mono">{credit(m, printed)} · Select the page to enlarge it</span></figcaption>
      </figure>
      {page.kind === "chart" && (
        <ol className="tm-chart">
          {page.steps.map((s, i) => <Step key={s.n} m={m} pdf={pdf} s={s} next={page.steps[i + 1]?.n} />)}
        </ol>
      )}
      {page.kind === "notes" && page.notes.map((n, i) => n.k === "p"
        ? <p key={i} className="tm-lines">{linkDocs(show(n.t), m.id)}</p>
        : (
          <aside key={i} className={`callout ${calloutKind(n.k)}`}>
            <strong>{n.k}</strong>
            <p className="tm-lines">{linkDocs(show(n.t), m.id)}</p>
          </aside>
        ))}
      {page.kind === "notes" && page.tests.length > 0 && (
        <div className="tm-tests">
          {page.tests.map((t, i) => (
            <section key={i}>
              {t.title && <p className="tm-tests-head">{show(t.title)}</p>}
              {t.lines.map((l, j) => <p key={j}>{linkDocs(show(l), m.id)}</p>)}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Step({ m, pdf, s, next }: { m: Manual; pdf: number; s: ChartStep; next?: string }) {
  const lead = (to: string) => {
    if (to === "NEXT") return next ? <a href={`#${chartStepId(pdf, next)}`}>Go to step {next}</a> : null;
    const t = chartTarget(m, to, pdf);
    return t ? <Link href={`${sectionPath(m, t.section)}#${t.hash}`}>{show(to)}</Link> : linkDocs(show(to), m.id);
  };
  return (
    <li id={chartStepId(pdf, s.n)}>
      <p className="tm-chart-q"><span className="mono">{s.n}</span>{show(s.q)}</p>
      {s.warn && (
        <p className={`tm-chart-warn ${calloutKind(s.warn)}`}>
          <a href={`#p${pdf + 1}`}>Read the {s.warn.toLowerCase()} on the facing page before this step</a>
        </p>
      )}
      <dl className="tm-chart-to">
        {s.yes && <div><dt>Yes</dt><dd>{lead(s.yes)}</dd></div>}
        {s.no && <div><dt>No</dt><dd>{lead(s.no)}</dd></div>}
        {s.then && <div><dt>Then</dt><dd>{lead(s.then)}</dd></div>}
      </dl>
      {(s.tests || s.reason || s.known?.length || s.problems?.length) && (
        <dl className="tm-chart-info">
          {s.tests && <div><dt>Test options</dt>{s.tests.map((t, i) => <dd key={i}>{linkDocs(show(t), m.id)}</dd>)}</div>}
          {s.reason && <div><dt>Reason for question</dt><dd>{show(s.reason)}</dd></div>}
          {!!s.known?.length && <div><dt>Known info</dt><dd>{s.known.join("; ")}</dd></div>}
          {!!s.problems?.length && <div><dt>Possible problems</dt><dd>{s.problems.join("; ")}</dd></div>}
        </dl>
      )}
    </li>
  );
}
