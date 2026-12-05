import Link from "next/link";
import { photoById } from "./data";
import { glossary, entryPath, TERM } from "./glossary";
import type { Chapter, Entry } from "./glossary";
import { Drawer, DrawerTrigger } from "./Drawer";
import { PhotoFigure } from "./ui";
import { linkDocs } from "./docLinks";

export function entryOf(id: string): Entry {
  const e = glossary[id];
  if (!e) throw new Error(`glossary: no entry "${id}"`);
  return e;
}

/** Turns [[id|words]] into a term that opens that entry. split() yields text, id, words, text... */
const withTerms = (text: string) => {
  const parts = text.split(TERM);
  return parts.map((part, i) => {
    if (i % 3 === 0) return <span key={i}>{linkDocs(part)}</span>;
    if (i % 3 === 2) return null;
    entryOf(part); // an unknown id fails the build
    return <DrawerTrigger key={i} id={part} href={entryPath(part)}>{parts[i + 1]}</DrawerTrigger>;
  });
};

export function Chapters({ chapters }: { chapters: Chapter[] }) {
  return chapters.map((c) => <div key={c.title} className="about-ch"><h3>{c.title}</h3>
    <div>{c.paragraphs.map((p, i) => <p key={i}>{withTerms(p)}</p>)}
      {c.list && <ul>{c.list.map((i) => <li key={i}>{linkDocs(i)}</li>)}</ul>}</div></div>);
}

export function Sources({ sources }: { sources: Entry["sources"] }) {
  return <div className="mono">Further reading: {sources.map((s, i) => [i > 0 && " · ", <a key={s.url} href={s.url} rel="noopener">{s.label}</a>])}</div>;
}

export function EntryPhotos({ ids }: { ids?: string[] }) {
  return ids?.map((id) => <PhotoFigure key={id} p={photoById(id)!} thumb />);
}

/** An entry in the side panel, with a link to its own page. Place it outside paragraphs. */
export function EntryDrawer({ id }: { id: string }) {
  const e = entryOf(id);
  return (
    <Drawer id={id} kicker={`Glossary · ${e.category}`} title={e.title}>
      <p>{e.intro}</p>
      <Link href={entryPath(id)} className="drawer-more">Open the full entry</Link>
      <Chapters chapters={e.chapters} />
      <EntryPhotos ids={e.photos} />
      <Sources sources={e.sources} />
    </Drawer>
  );
}
