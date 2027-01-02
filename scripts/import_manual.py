#!/usr/bin/env python3
"""Import a technical manual capture into the site.

  .venv/bin/python scripts/import_manual.py CAPTURE --pdf "path/to/manual.pdf" --pdf-name NAME.pdf

CAPTURE is the capture-technical-manual output (the folder with manifest.json, pages/
and web/). Two layouts, picked from the printed page numbers:

  paragraphs   maintenance manuals (2-15. TITLE): one section per numbered paragraph or appendix
  parts        repair parts lists (RPSTL), whose folios are work packages ("0002 00-1"): one
               section per work package (illustration plate plus parts list, the special tools,
               the cross-reference indexes), titled from the contents list

Writes:

  data/manuals/<tm>.json          sections (paragraphs, appendices) as blocks, figures, tables
  public/manuals/<tm>/images/     figure WebP (and thumbs/), table crops in tables/
  public/manuals/<tm>/cover.webp  first PDF page (rendered with macOS sips)
  public/manuals/<tm>/<NAME>.pdf  the original PDF, renamed

Text stays exactly as the capture has it (typos included). The only repairs are to
headings the PDF text layer letter-spaced ("2 - 3 5 . 2 ." -> "2-35.2."), so the
section split works. Repairs for display happen at render time.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Words kept upper case when headings are turned into sentence case.
ACRONYMS = {"DCA", "TMDE", "NSN", "SAE", "DDA", "EIR", "EIRS", "FTIS", "RPM", "TDC", "UNC", "UNF", "DB2", "PSI", "ID", "OD", "L", "STEICER", "I", "II", "III", "IV", "V", "VI", "VII"}
PROPER = {"ARMY": "Army", "MARINE": "Marine", "CORPS": "Corps", "AIR": "Air", "FORCE": "Force"}


def sentence_case(s: str) -> str:
    words = []
    for w in s.split():
        core = re.sub(r"[^A-Za-z]", "", w)
        if core in PROPER:
            words.append(w.replace(core, PROPER[core]))
        elif not core or any(c.isdigit() for c in w) or core.upper() in ACRONYMS or core != core.upper():
            words.append(w)  # numbers, part numbers, acronyms, already mixed case
        else:
            words.append(w.lower())
    out = " ".join(words)
    return out[:1].upper() + out[1:]


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# "(Cont'd)", also letter-spaced ("(Co n t ' d)") or with its closing bracket lost at the end of a line.
CONT = re.compile(r"\s*(?:[\(\[]\s*|\b)C\s*[oe]\s*n\s*t\s*.?\s*d\s*(?:\)|$)", re.I)


def strip_cont(s: str) -> str:
    """Title before any "(Cont'd)" marker (text after it is body text on the page)."""
    return CONT.split(s, 1)[0].strip()


# A paragraph heading printed in a ruled box, whose side rules the text layer reads as "1", "I", "l" or "|":
# "1 2-45. DCA TROUBLESHOOTING | I", "I 2-42. STEERING SYSTEM TESTS These steering system tests ...". A "1" needs
# the space after it: "12-44." is a chapter 12 paragraph, and heading() already reads a page digit run on.
BOXED = re.compile(r"^(?:[1Il|] |[Il|])(\d{1,2}-\d{1,3}(?:\.\d+)?)\.\s+([A-Z0-9/&(),'’?-]+(?: +[A-Z0-9/&(),'’?-]+)*)(?:\s*\|\s*[1Il|]?)?(?:\s+([A-Z][a-z].*))?$")


def boxed_heading(line: str) -> tuple[str, str, str] | None:
    """(paragraph id, title, body text run onto the line) for a boxed heading, else None.
    A "(Cont'd)" running head is left to heading(), which already knows it is no new paragraph."""
    if CONT.search(line):
        return None
    m = BOXED.match(line.strip())
    if not m or len(re.findall(r"[A-Z]{2,}", m.group(2))) < 1:
        return None
    title = re.sub(r"\s+[1Il|]$", "", m.group(2).strip())  # the right-hand box rule read as a last word
    return m.group(1), title, (m.group(3) or "").strip()


def split_title(s: str) -> tuple[str, str]:
    """'TABULATED DATA. Engine tabulated data is ...' -> ('TABULATED DATA', 'Engine tabulated data is ...').

    Also returns text that followed a "(Cont'd)" marker as the remainder."""
    parts = CONT.split(s, 1)
    head, rest = parts[0].strip(), (parts[1].strip() if len(parts) > 1 else "")
    m = re.match(r"^(.*?[A-Z0-9)\]])\.?\s+([A-Z][a-z].*)$", head)
    if m and m.group(1) == m.group(1).upper():
        head, rest = m.group(1), (m.group(2) + " " + rest).strip()
    return head, rest


def join_spaced(s: str) -> str:
    """Rejoin words the text layer letter-spaced: 'I N TAKE' -> 'INTAKE', 'CALIBRAT I O N' -> 'CALIBRATION'."""
    s = s.replace("TABUL ATED", "TABULATED")
    s = re.sub(r"\b((?:[A-Z] ){2,})([A-Z]{2,})\b", lambda m: m.group(1).replace(" ", "") + m.group(2), s)
    s = re.sub(r"\b([A-Z]{2,})((?: [A-Z]){2,})\b", lambda m: m.group(1) + m.group(2).replace(" ", ""), s)
    return s


# "2 - 3 5 . 2 . ( 6 . 5 L ) FUEL ... CALIBRAT I O N This task covers:" (letter-spaced text layer)
SPACED_ID = re.compile(r"^((?:\d ?)+- ?(?:\d ?)+(?:\. ?(?:\d ?)+)?)\. ?(.+)$")


def despace_heading(line: str) -> tuple[str, str] | None:
    m = SPACED_ID.match(line)
    if not m or " " not in m.group(1) or " | " in line:
        return None
    if not re.match(r"^[(A-Z]", m.group(2)) or not re.search(r"[A-Z]{4,}", m.group(2)):
        return None
    pid = m.group(1).replace(" ", "")
    title = m.group(2)
    title = re.split(r"\s+This task covers:?", title)[0]
    title = re.sub(r"\(\s*([\d .]+L)\s*\)", lambda x: "(" + x.group(1).replace(" ", "") + ")", title)
    title = re.sub(r"\b([A-Z]{2,})((?: [A-Z])+)\b", lambda x: x.group(1) + x.group(2).replace(" ", ""), title)
    title = re.sub(r"\b([A-Z]{2,}) ([A-Z])\b(?= |$)", r"\1\2", title)  # "STA N D" leftovers
    return pid, title.strip()


def parse_toc(md: str) -> dict[str, str]:
    """'CHAPTER 1 | INTRODUCTION . . . 1-1' -> {'CHAPTER 1': 'INTRODUCTION'}"""
    out = {}
    for m in re.finditer(r"^(CHAPTER \d+|APPENDIX [A-Z])\.?\s*\|\s*([A-Z][A-Z/ ,&-]+?)\s*(?:\||\.\s\.)", md, re.M):
        out[m.group(1)] = m.group(2).strip()
    for m in re.finditer(r"^(?:# )?(APPENDIX [A-Z])\.\s+([A-Z][A-Z/ ,&()-]+?)\s*(?:\. \.|$)", md, re.M):
        out.setdefault(m.group(1), m.group(2).strip())
    return out


WP_FOLIO = re.compile(r"^(\d{4}) \d{2}(?:-|$)")
WP_ENTRY = re.compile(r"(?:(\d{4}) )?([A-Z][A-Za-z0-9 ,()./&'-]*?)\s*(?:\.\s*){3,}(\d{4}) 00\b")


# Bulletins number their paragraphs plainly ("1. PURPOSE.") under "SECTION I. GENERAL" headings.
PLAIN_HEAD = re.compile(r"^(\d{1,3})\.\s+([A-Z][A-Z0-9 ,/&()'\-]*[A-Z)])(?:\.|(?=\s)|$)\s*(.*)$")
SECTION_HEAD = re.compile(r"^SECTION ([IVX]+)\.\s+(.+)$")
PARA_TOC = re.compile(r"^(\d+-\d+(?:\.\d+)?)\. \| ([^|]+?) \| [\dA-Z]+-[\d.]+$", re.M)


def squash(s: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", s.upper())


def parse_para_toc(md: str) -> dict[str, str]:
    """'3-26. | Engine Preparation (6.2 L and 6.5 L) | 3-174' -> {'3-26': 'Engine Preparation (6.2 L and 6.5 L)'}"""
    return {m.group(1): re.sub(r"[\s.]+$", "", m.group(2)) for m in PARA_TOC.finditer(md)}


def parse_wp_toc(md: str) -> list[dict]:
    """RPSTL contents: 'GROUP 01 | ENGINE' then '0100 Engine and container assembly . . . 0002 00'."""
    out, group = [], None
    for line in md.splitlines():
        m = re.match(r"^GROUP (\d+)\s*\|\s*(.+)$", line.strip())
        if m:
            group = f"Group {m.group(1)}. {sentence_case(m.group(2))}"
            continue
        for e in WP_ENTRY.finditer(line):
            code, title, wp = e.group(1), " ".join(e.group(2).split()), e.group(3)
            title = re.sub(r"^TABLE OF CONTENTS.*?\bNo\.\s*", "", title)  # the list's own heading
            if not code:  # introduction and the indexes stand outside the functional groups
                label = "Cross-reference indexes" if "INDEX" in title.upper() else "Introduction"
            else:
                label = group
            out.append({"wp": wp, "code": code, "group": label, "title": sentence_case(title) if title.isupper() else title})
    return out


class Builder:
    skip_text = False

    def __init__(self, capture: Path):
        self.cap = capture
        self.units: list[dict] = []
        self.unit: dict | None = None
        self.chapter: str | None = None
        self.section: str | None = None
        self.page: tuple[int, str | None] = (0, None)
        self.page_marked = False
        self.toc: dict[str, str] = {}
        self.pending_text = ""

    # -- units
    def new_unit(self, **kw) -> None:
        self.unit = {"blocks": [], "pages": [], **kw}
        self.units.append(self.unit)
        self.page_marked = False
        self.mark_page()

    def wordiness(self, title: str) -> float:
        """Share of a title's words that the manual prints elsewhere."""
        ws = re.findall(r"[A-Za-z]{2,}", title)
        return sum(w.upper() in self.vocab for w in ws) / len(ws) if ws else 0

    def rejoin(self, title: str) -> str:
        """Rejoin pieces of a letter-spaced word ("ALT ERNATOR") when together they make a word the contents use."""
        words, out = title.split(), []
        i = 0
        while i < len(words):
            for j in range(min(len(words), i + 6), i + 1, -1):
                joined = "".join(words[i:j])
                if joined.isalpha() and joined.upper() in self.vocab and not all(w.upper() in self.vocab for w in words[i:j]):
                    out.append(joined)
                    i = j
                    break
            else:
                out.append(words[i])
                i += 1
        return " ".join(out)

    def listed_heading(self, line: str) -> tuple[str, str] | None:
        """A heading the strict patterns miss ("6 - 3 . 1 . 100 AMPERE ...", "2 - 1 6 . A S S E M B LY",
        "14-7 BLAST SHIELD REPLACEMENT"), taken only when the contents list that paragraph with the same letters."""
        m = re.match(r"^((?:\d ?)+- ?(?:\d ?)+(?:\. ?(?:\d ?)+)?)\.? ?(.+)$", line)
        if not m or " | " in line:
            return None
        pid = m.group(1).replace(" ", "")
        listed = self.para_toc.get(pid)
        title = re.split(r"\s+This task covers:?", m.group(2))[0]
        if not listed or not squash(strip_cont(title)).startswith(squash(listed)):
            return None
        return pid, title.strip()

    def next_heading(self, line: str) -> tuple[str, str] | None:
        """A mixed-case heading ("2-5. Sealing Compound, Curing (MIL-S-11031)") the contents do not list,
        taken only when it is the next paragraph number after the current one."""
        m = re.match(r"^(\d+)-(\d+)\.\s+([A-Z][A-Za-z0-9 ,/&()'\-]{2,90})$", line)
        if not m or not (self.unit and self.unit["kind"] == "para" and self.unit.get("id")):
            return None
        cur = re.match(r"^(\d+)-(\d+)$", self.unit["id"])
        if not cur or cur.group(1) != m.group(1) or int(m.group(2)) != int(cur.group(2)) + 1:
            return None
        return f"{m.group(1)}-{m.group(2)}", m.group(3)

    def mark_page(self) -> None:
        if self.unit is None or self.page_marked:
            return
        pdf, printed = self.page
        self.unit["blocks"].append({"t": "page", "pdf": pdf, "printed": printed})
        if pdf not in self.unit["pages"]:
            self.unit["pages"].append(pdf)
        self.page_marked = True

    def add(self, block: dict) -> None:
        if getattr(self, "pending_section", None):
            # A bulletin section with no numbered paragraph of its own (vehicle patterns, color tables).
            roman, name, rest = self.pending_section
            self.pending_section = None
            nice = sentence_case(name)
            self.new_unit(slug=f"section-{roman.lower()}-{slugify(nice)}"[:80].rstrip("-"), kind="para", id=roman,
                          chapter=None, section=self.section, title=nice)
            if rest:
                self.unit["blocks"].append({"t": "h", "level": 2, "text": rest})
        self.mark_page()
        self.unit["blocks"].append(block)

    # -- pages
    def run(self, n_pages: int) -> None:
        self.toc = {}
        self.para_toc: dict[str, str] = {}
        words: dict[str, int] = {}
        for n in range(1, n_pages + 1):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            if p.exists():
                self.toc.update(parse_toc(p.read_text()))
                for k, v in parse_para_toc(p.read_text()).items():
                    self.para_toc.setdefault(k, v)
                for w in re.findall(r"[A-Za-z]{2,}", p.read_text()):
                    words[w.upper()] = words.get(w.upper(), 0) + 1
        # Words the manual prints often: a letter-spaced heading's pieces ("PREPAR ATION") are not among them.
        self.vocab = {w for w, c in words.items() if c >= 3}
        # Cover and contents pages come before the first numbered paragraph; headings there ("# APPENDIX D"
        # on a cover tab strip) are not sections.
        self.first_para_page = 0
        for n in range(1, n_pages + 1):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            if p.exists() and re.search(r"^(?:## )?\d+-\d+\. [A-Z]", p.read_text(), re.M):
                self.first_para_page = n
                break
        # No "2-15." paragraphs: a bulletin whose paragraphs are numbered plainly under SECTION headings.
        self.plain, self.last_plain, self.pending_section = False, 0, None
        if not self.first_para_page:
            for n in range(1, n_pages + 1):
                p = self.cap / "pages" / f"page-{n:03d}.md"
                if p.exists() and re.search(r"^SECTION [IVX]+\. [A-Z]", p.read_text(), re.M) and any(
                        self.plain_head(l) for l in p.read_text().splitlines()):
                    self.plain, self.first_para_page = True, n
                    break
        # A bulletin's contents name each section ("SECTION VII. | VEHICLE CAMOUFLAGE PATTERNS | 39").
        self.section_toc = {}
        for n in range(1, (self.first_para_page or 1)):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            for m in re.finditer(r"^SECTION ([IVX]+)\.\s*(?:\|\s*)?(.+?)(?:\s*\|\s*[\dA-Z-]+)?$", p.read_text() if p.exists() else "", re.M):
                self.section_toc.setdefault(m.group(1), m.group(2).replace(" | ", " ").strip())
        self.new_unit(slug="front-matter", kind="front", id=None, chapter=None, section=None,
                      title="Warnings and front matter")
        for n in range(1, n_pages + 1):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            if p.exists():
                self.read_page(n, p.read_text())

    @staticmethod
    def plain_head(line: str):
        m = PLAIN_HEAD.match(line.strip())
        return m if m and len(re.findall(r"[A-Z]", m.group(2))) >= 4 else None

    def plain_heading(self, line: str) -> bool:
        """Bulletin headings: "SECTION VI. CAMOUFLAGING PROCEDURES" and "24. CAMOUFLAGE PATTERN PAINTING".
        A paragraph number must run on from the last one, so numbered steps and lists stay text."""
        line = re.sub(r"^T[BM] [\d-]+[A-Z&]*\s+(?=SECTION )", "", line.replace(" | ", " "))
        m = SECTION_HEAD.match(line)
        if m:
            name, rest = m.group(2), ""
            listed = self.section_toc.get(m.group(1))
            if listed and squash(name).startswith(squash(listed)) and squash(name) != squash(listed):
                # The text layer ran the next heading onto the section's line: split it off at the contents title.
                words = name.split()
                for k in range(1, len(words) + 1):
                    if squash(" ".join(words[:k])) == squash(listed):
                        name, rest = " ".join(words[:k]), " ".join(words[k:])
                        break
            self.section = f"Section {m.group(1)}. {sentence_case(name)}"
            self.pending_section = (m.group(1), name, rest)
            return True
        m = self.plain_head(line)
        if not m or int(m.group(1)) <= self.last_plain:
            return False
        pid, title, rest = m.group(1), m.group(2), m.group(3).strip()
        # "18. MATERIAL SAFETY DATA SHEETS (MSDS) MSDS are prepared ...": the text opens with the acronym.
        r = re.match(r"^(.*\((\w+)\))\s+(\2)$", title)
        if r:
            title, rest = r.group(1), f"{r.group(3)} {rest}".strip()
        self.last_plain, self.pending_section = int(pid), None
        nice = sentence_case(title)
        self.new_unit(slug=f"{pid}-{slugify(nice)}"[:80].rstrip("-"), kind="para", id=pid, chapter=None,
                      section=self.section, title=nice)
        if rest:
            self.add({"t": "p", "text": rest})
        return True

    @staticmethod
    def printed_of(md: str) -> str | None:
        m = re.search(r"printed page (.+?) -->", md)
        return m.group(1).strip() if m and m.group(1).strip() != "None" else None

    def read_page(self, n: int, md: str) -> None:
        self.page = (n, self.printed_of(md))
        self.page_marked = False
        # A contents page lists chapters and appendices as headings ("# APPENDIX D. ..."); they are
        # entries, not the start of a section, so they stay text of the front matter.
        self.in_toc = self.unit["kind"] == "front" and (bool(re.search(r"^TABLE OF CONTENTS\b", md, re.M))
                                                        or len(re.findall(r"(?:\. ){4,}", md)) >= 5
                                                        or n < getattr(self, "first_para_page", 0))
        self.read_body(md)

    def read_body(self, md: str) -> None:
        body, _, figs = md.partition("\n---\n")
        lines = [] if self.skip_text else [l.rstrip() for l in body.splitlines()]
        i = 0
        while i < len(lines):
            line = lines[i].strip()
            i += 1
            if not line or line.startswith("<a id=") or line.startswith("<!--"):
                continue
            # Text layer slips: a paragraph heading split into cells ("3-81.2. | SERPENTINE ...") and
            # a stray bracket before a step number ("( 14. Remove ...").
            if not PARA_TOC.match(line):  # a task summary row ("6-7. | STE/ICE-R ... | 6-62") stays a row
                line = re.sub(r"^(\d+-\d+(?:\.\d+)?\.) \| (?=[A-Z]{3})", r"## \1 ", line)
            line = re.sub(r"^\(\s+(?=\d+\. [A-Z])", "", line)
            boxed = boxed_heading(line) if self.unit["kind"] != "back" else None
            if boxed:
                line = f"## {boxed[0]}. {boxed[1]}"
                if boxed[2]:
                    lines.insert(i, boxed[2])  # body text the text layer ran onto the heading line
            if getattr(self, "plain", False) and re.fullmatch(r"T[BM] \d[\d-]*[A-Z&]*", line):
                continue  # a bare running head ("TB 43-0209") the capture kept as text
            if getattr(self, "plain", False) and SECTION_HEAD.match(re.sub(r"^T[BM] [\d-]+[A-Z&]*\s+", "", line)):
                # A section title that wraps: "COLORS FOR VEHICLES, ..." then "AND MATERIALS HANDLING EQUIPMENT".
                j = i
                while j < len(lines) and not lines[j].strip():
                    j += 1
                nxt = lines[j].strip() if j < len(lines) else ""
                if nxt and nxt == nxt.upper() and re.match(r"^(AND|OF|FOR|TO) [A-Z]", nxt) and " | " not in nxt:
                    line, i = f"{line} {nxt}", j + 1
            if line.startswith("# Section") and re.search(r"(,| AND)$", line, re.I):
                # A section heading that wraps: the rest is the next upper-case line.
                j = i
                while j < len(lines) and not lines[j].strip():
                    j += 1
                if j < len(lines) and lines[j].strip() == lines[j].strip().upper():
                    line, i = f"{line} {lines[j].strip()}", j + 1
            # The index can open on a page headed "INDEX (Cont'd)" when its first page was replaced by a change.
            if re.fullmatch(r"INDEX(?: \(Cont[’']d\))?", line) and self.unit["kind"] != "back":
                self.chapter = self.section = None
                self.new_unit(slug="index-and-back-matter", kind="back", id=None, chapter=None, section=None,
                              title="Index and back matter")
                continue
            if self.heading(line):
                continue
            if line in self.toc.values():
                continue  # the chapter title line printed under "CHAPTER N"
            if line.startswith("> **") and line.endswith("**"):
                kind = line.strip("> *").upper()
                text = []
                while i < len(lines) and not lines[i].strip():
                    i += 1
                while i < len(lines) and lines[i].strip() and not lines[i].strip().startswith(("#", "> **")):
                    text.append(lines[i].strip())
                    i += 1
                self.add({"t": "note", "kind": kind, "text": " ".join(text)})
                continue
            if " | " in line:
                last = self.unit["blocks"][-1] if self.unit["blocks"] else None
                cells = [c.strip() for c in line.split(" | ")]
                if last and last["t"] == "rows":
                    last["rows"].append(cells)
                else:
                    self.add({"t": "rows", "rows": [cells]})
                continue
            m = re.match(r"^(\d+)\.\s+(.+)$", line)
            if m:
                self.add({"t": "step", "n": m.group(1), "text": m.group(2)})
                continue
            m = re.match(r"^([a-z])\.\s+([A-Z][^.]{1,60})$", line)
            if m:
                self.add({"t": "h", "level": 3, "text": line})
                continue
            self.add({"t": "p", "text": line})
        for m in re.finditer(r"^\*\*(p\d+-(img|tbl)\d+)\*\*.*?(?:\[data: data/tables/([^\]]+)\.json\])?$", figs, re.M):
            fid, kind, key = m.group(1), m.group(2), m.group(3)
            self.add({"t": "fig", "id": fid} if kind == "img" else {"t": "tbl", "id": fid, "key": key})

    def heading(self, line: str) -> bool:
        """Handle chapter, appendix, section and paragraph headings. True if consumed."""
        if line.startswith("# "):
            text = strip_cont(line[2:])
            if getattr(self, "in_toc", False):
                self.add({"t": "p", "text": text})
                return True
            m = re.match(r"^CHAPTER (\d+)", text)
            if m:
                self.chapter, self.section = m.group(1), None
                return True
            m = re.match(r"^APPENDIX ([A-Z])", text)
            if m:
                letter = m.group(1)
                if not (self.unit and self.unit["kind"] == "appendix" and self.unit["id"] == letter):
                    name = self.toc.get(f"APPENDIX {letter}", "")
                    self.chapter, self.section = None, None
                    self.new_unit(slug=f"appendix-{letter.lower()}-{slugify(name)}".rstrip("-"), kind="appendix",
                                  id=letter, chapter=None, section=None,
                                  title=f"Appendix {letter}. {sentence_case(name)}" if name else f"Appendix {letter}")
                return True
            m = re.match(r"^Section ([IVX]+)\.\s*(.+)$", text)
            if m and self.chapter:
                self.section = f"Section {m.group(1)}. {sentence_case(m.group(2))}"
                return True
            self.add({"t": "h", "level": 2, "text": text})
            return True
        para = None
        if line.startswith("## "):
            m = re.match(r"^(\d+-\d+(?:\.\d+)?|[A-F]-\d+)\.\s+(.+)$", line[3:])
            if m:
                para = (m.group(1), m.group(2))
            else:
                self.add({"t": "h", "level": 2, "text": strip_cont(line[3:])})
                return True
        else:
            if getattr(self, "plain", False) and self.unit["kind"] in ("front", "para") and not getattr(self, "in_toc", False):
                return self.plain_heading(line)
            if not self.chapter:
                return False  # front matter: change lists look like spaced ids
            para = despace_heading(line) or self.listed_heading(line) or self.next_heading(line)
        if not para:
            return False
        pid, title = para
        if self.unit["kind"] == "back":
            return False  # index entries ("2-3.1. M1113/M1114") are not headings
        stray = re.match(r"^1(\d+-\d+(?:\.\d+)?)$", pid)
        if stray and self.chapter and stray.group(1).startswith(self.chapter + "-"):
            pid = stray.group(1)  # a page-number digit run into the heading ("12-21" for "2-21")
        if CONT.search(title) and self.unit["kind"] == "para" and self.unit["id"] != pid:
            # A "(Cont'd)" running head for a paragraph already passed is a misprint on a later paragraph's
            # page ("3-4 ... (Cont'd)" in chapter 9), and one with a page digit run on ("18-34" in 18-3) is the
            # current paragraph: no new section either way.
            seen = any(u.get("kind") == "para" and u.get("id") == pid for u in self.units)
            if seen or (pid[:-1] == self.unit["id"] and pid not in self.para_toc):
                return True
        if re.match(r"^\d+-", pid) and self.unit["kind"] != "appendix":
            self.chapter = pid.split("-")[0]
        title, rest = split_title(join_spaced(title))
        if rest:
            self.pending_text = rest
        if re.match(r"^[A-F]-", pid) or self.unit["kind"] == "appendix":
            self.add({"t": "h", "level": 2, "text": f"{pid}. {title}"})
            if self.pending_text:
                self.add({"t": "p", "text": self.pending_text})
                self.pending_text = ""
            return True
        if not (self.unit["kind"] == "para" and self.unit["id"] == pid):
            # A heading the text layer letter-spaced ("PREPA R ATION", "FU EL") reads cleanly in the contents:
            # take the contents spelling when both hold the same letters.
            listed = self.para_toc.get(pid)
            if listed and squash(listed) == squash(title) and self.wordiness(listed) > self.wordiness(title):
                title = listed.upper()
            elif listed and difflib.SequenceMatcher(None, squash(listed), squash(title)).ratio() >= 0.8:
                title = listed.upper()  # OCR slips in a heading the contents print cleanly ("STEACE-F?" for "STE/ICE-R")
            else:
                title = self.rejoin(title)
            nice = sentence_case(title)
            self.new_unit(slug=f"{pid}-{slugify(nice)}"[:80].rstrip("-"), kind="para", id=pid, chapter=self.chapter,
                          section=self.section, title=nice)
        if self.pending_text:
            self.add({"t": "p", "text": self.pending_text})
            self.pending_text = ""
        return True


class PartsBuilder(Builder):
    """Repair parts list: one unit per work package, found from each page's folio."""

    def run(self, n_pages: int) -> None:
        self.wps = {}
        for n in range(1, min(n_pages, 12) + 1):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            if p.exists():
                for e in parse_wp_toc(p.read_text()):
                    self.wps.setdefault(e["wp"], e)
        self.new_unit(slug="front-matter", kind="front", id=None, chapter=None, section=None,
                      title="Warnings and front matter")
        for n in range(1, n_pages + 1):
            p = self.cap / "pages" / f"page-{n:03d}.md"
            if p.exists():
                self.read_page(n, p.read_text())

    def read_page(self, n: int, md: str) -> None:
        printed = self.printed_of(md)
        self.page = (n, printed)
        self.page_marked = False
        m = WP_FOLIO.match(printed or "")
        # Back matter opens with the authentication page or the DA Form 2028 (printed in capitals).
        if re.search(r"^(By Order of the Secretary|RECOMMENDED CHANGES TO\b)", md, re.M) and self.unit["kind"] != "back":
            self.new_unit(slug="forms-and-back-matter", kind="back", id=None, chapter=None, section=None,
                          title="Forms and back matter")
        elif m and self.unit["kind"] != "back" and not (self.unit["kind"] == "wp" and self.unit["id"] == m.group(1)):
            wp = m.group(1)
            e = self.wps.get(wp, {"group": None, "title": f"Work package {wp}", "code": None})
            self.new_unit(slug=f"{wp}-{slugify(e['title'])}"[:80].rstrip("-"), kind="wp", id=wp,
                          chapter=e["group"], section=None, title=e["title"], code=e["code"])
        # Plates and parts lists are carried by their figure and table records; the page text
        # of a parts list would only repeat the table. Introduction and front matter keep text.
        self.skip_text = self.unit["kind"] == "wp" and self.unit["id"] != "0001"
        self.read_body(md)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("capture")
    ap.add_argument("--pdf", required=True, help="the original PDF")
    ap.add_argument("--pdf-name", required=True, help="download file name, from the cover")
    ap.add_argument("--id", help="manual id (default: the capture folder name, e.g. tm-9-2815-237-34)")
    a = ap.parse_args()

    cap = Path(a.capture).expanduser().resolve()
    if not (cap / "manifest.json").exists():
        subs = [d for d in cap.iterdir() if (d / "manifest.json").exists()]
        cap = subs[0]
    tm = a.id or cap.name
    web = cap / "web"
    manifest = {r["id"]: r for r in json.loads((cap / "manifest.json").read_text())}
    content = {r["id"]: r for r in json.loads((web / "content.json").read_text())}
    tables_index = json.loads((web / "data" / "tables_index.json").read_text())
    n_pages = len(json.loads((cap / "structure.json").read_text()))

    structure = json.loads((cap / "structure.json").read_text())
    wp_pages = sum(bool(WP_FOLIO.match(r.get("printed_page") or "")) for r in structure)
    layout = "parts" if wp_pages > 0.3 * len(structure) else "paragraphs"
    b = PartsBuilder(cap) if layout == "parts" else Builder(cap)
    b.run(n_pages)
    plain = getattr(b, "plain", False)
    for u in b.units:  # page text can still name a figure the capture excluded
        u["blocks"] = [x for x in u["blocks"] if x["t"] != "fig" or x["id"] in content]
    units = [u for u in b.units if any(x["t"] != "page" for x in u["blocks"])]
    if len(units) == 1 and units[0]["kind"] == "front":
        # No numbered paragraphs found (hand receipts, short bulletins): the one section is the whole text.
        units[0]["title"] = "Full text"
    for u in units:  # a page marker with nothing after it belongs to the next section
        while u["blocks"][-1]["t"] == "page":
            u["pages"].remove(u["blocks"].pop()["pdf"])

    if layout == "paragraphs":
        units = split_rpstl_appendix(units, content)

    # Unique slugs (a paragraph id can only start one unit, but be safe).
    seen: dict[str, int] = {}
    for u in units:
        k = seen.get(u["slug"], 0)
        seen[u["slug"]] = k + 1
        if k:
            u["slug"] = f"{u['slug']}-{k + 1}"
        printed = [x["printed"] for x in u["blocks"] if x["t"] == "page" and x["printed"]]
        if u["kind"] == "para" and not plain:  # paragraph pages are folioed "6-2"; a bare digit ("1") is a misread folio
            printed = [x for x in printed if re.match(r"^[A-Z\d]+-[\d.]+$", x)]
        u["printed"] = [printed[0], printed[-1]] if printed else None
        u.setdefault("code", None)

    figures = {}
    # Work packages that share a contents title ("Special tools" x4): add the figure number.
    titles = [u["title"] for u in units if u["kind"] == "wp"]
    for u in units:
        if u["kind"] == "wp" and titles.count(u["title"]) > 1:
            fig = next((x["id"] for x in u["blocks"] if x["t"] == "fig"), None)
            m = re.match(r"Figure (\d+)", (content.get(fig) or {}).get("caption") or "")
            if m:
                u["title"] = f"{u['title']} (figure {m.group(1)})"
                u["slug"] = f"{u['id']}-{slugify(u['title'])}"
    paragraphs = any(u["kind"] == "para" for u in units)
    for fid, c in content.items():
        m = manifest.get(fid, {})
        if paragraphs and not plain and re.fullmatch(r"\d+", c.get("printed_page") or ""):
            c["printed_page"] = None  # paragraph pages are folioed "6-2"; a bare digit is a misread folio
        figures[fid] = {
            "id": fid, "kind": c.get("kind"), "page": c["page"], "printed_page": c.get("printed_page"),
            "caption": c.get("caption"), "alt": c.get("alt"), "callouts": c.get("callouts") or [],
            "width": c["width"], "height": c["height"], "needs_review": bool(c.get("needs_review")),
            "image": f"manuals/{tm}/{c['image']}", "thumb": f"manuals/{tm}/{c['thumb']}",
            "paragraph": m.get("paragraph"),
        }

    tables = {}
    by_source = {}
    for t in tables_index:
        for sid in t["source_ids"]:
            by_source[sid] = t["key"]
    for f in sorted((web / "data" / "tables").glob("*.json")):
        t = json.loads(f.read_text())
        crops = [f"manuals/{tm}/tables/{sid}.webp" for sid in t.get("source_ids", []) if (web / "tables" / f"{sid}.webp").exists()]
        tables[t["key"]] = {"key": t["key"], "title": t.get("title"), "columns": t.get("columns") or [],
                            "rows": t.get("rows") or [], "pages": t.get("pages") or [], "source_ids": t.get("source_ids") or [],
                            "crops": crops, **({"notes": t["notes"]} if t.get("notes") else {})}
    for u in units:
        for x in u["blocks"]:
            if x["t"] == "tbl" and not x.get("key"):
                x["key"] = by_source.get(x["id"])

    # Assets
    pub = ROOT / "public" / "manuals" / tm
    for sub in ("images", "thumbs", "tables"):
        if (pub / sub).exists():
            shutil.rmtree(pub / sub)
        shutil.copytree(web / sub, pub / sub)
    pdf_src = Path(a.pdf).expanduser()
    for old in pub.glob("*.pdf"):
        old.unlink()
    shutil.copyfile(pdf_src, pub / a.pdf_name)
    cover = render_cover(pdf_src, pub)

    out = {
        "id": tm,
        "source": "Generated by scripts/import_manual.py from the capture-technical-manual output. Do not hand-edit.",
        "pdf": {"file": f"manuals/{tm}/{a.pdf_name}", "bytes": (pub / a.pdf_name).stat().st_size, "pages": n_pages},
        "cover": cover,
        "layout": layout,
        "toc": b.toc,
        "sections": units,
        "figures": figures,
        "tables": tables,
    }
    dest = ROOT / "data" / "manuals" / f"{tm}.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    kinds = {k: sum(u["kind"] == k for u in units) for k in ("front", "para", "appendix", "wp", "back")}
    print(f"{dest.relative_to(ROOT)}: {len(units)} sections {kinds}, {len(figures)} figures, {len(tables)} tables, "
          f"{dest.stat().st_size // 1000} kB")
    for u in units:
        nb = sum(x["t"] != "page" for x in u["blocks"])
        print(f"  {u['slug']:<70} p.{u['printed'][0] if u['printed'] else '?'}  {len(u['pages'])} pages, {nb} blocks")


PLATE = re.compile(r"^Figure (\d+)\.\s*(.+?)\.?$")
INDEX_KEYS = {"nsn-index": "Cross-reference indexes", "part-number-index": "Cross-reference indexes",
              "kits-parts": "Kits", "bulk-parts": "Bulk items"}


def split_rpstl_appendix(units: list[dict], content: dict) -> list[dict]:
    """A maintenance manual can carry its parts list as an appendix (TB 9-2320-335-13&P, Appendix E):
    plates printed "Figure N. Title." each followed by a parts list table keyed fig-N-parts. Split
    such an appendix into one section per plate (plate plus parts list), then kits, bulk items and
    the cross-reference indexes. The page text of plate and parts list pages repeats the tables and
    callout digits, so those sections keep only their figures and tables."""
    out = []
    for u in units:
        plates = [x for x in u["blocks"] if x["t"] == "fig" and PLATE.match((content.get(x["id"]) or {}).get("caption") or "")]
        if u["kind"] != "appendix" or len(plates) < 5:
            out.append(u)
            continue
        parts: list[dict] = [dict(u, blocks=[], pages=[])]
        current = None
        pending_page = None

        def start(name: str, title: str) -> None:
            nonlocal current
            current = name
            parts.append({**u, "slug": f"appendix-{u['id'].lower()}-{slugify(title)}"[:80].rstrip("-"),
                          "title": f"Appendix {u['id']}. {title}", "blocks": [], "pages": []})

        for x in u["blocks"]:
            if x["t"] == "page":
                pending_page = x
                continue
            m = PLATE.match((content.get(x["id"]) or {}).get("caption") or "") if x["t"] == "fig" else None
            if m and current != f"fig-{m.group(1)}":
                name = re.sub(r"\s*\(Sheet \d+ of \d+\)", "", m.group(2)).rstrip(".")
                start(f"fig-{m.group(1)}", f"Figure {m.group(1)}. {name}")
            elif x["t"] == "tbl" and x.get("key") in INDEX_KEYS and current != INDEX_KEYS[x["key"]]:
                start(INDEX_KEYS[x["key"]], INDEX_KEYS[x["key"]])
            sec = parts[-1]
            if len(parts) > 1 and x["t"] not in ("fig", "tbl"):
                continue  # plate and list pages: text repeats the tables
            if pending_page and (not sec["blocks"] or sec["blocks"][-1] is not pending_page):
                sec["blocks"].append(pending_page)
                if pending_page["pdf"] not in sec["pages"]:
                    sec["pages"].append(pending_page["pdf"])
            pending_page = None
            sec["blocks"].append(x)
        out.extend(p for p in parts if any(b["t"] != "page" for b in p["blocks"]))
    return out


def render_cover(pdf: Path, pub: Path) -> dict:
    """First page as WebP on white (sips renders PDFs on macOS; OpenCV writes the WebP)."""
    import cv2

    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "cover.png"
        if shutil.which("sips"):
            subprocess.run(["sips", "-s", "format", "png", str(pdf), "--resampleWidth", "900", "--out", str(png)],
                           check=True, capture_output=True)
        else:  # not on macOS: PyMuPDF renders the same page at the same width
            import fitz
            page = fitz.open(str(pdf))[0]
            page.get_pixmap(matrix=fitz.Matrix(900 / page.rect.width, 900 / page.rect.width), alpha=False).save(str(png))
        img = cv2.imread(str(png), cv2.IMREAD_UNCHANGED)
    if img.ndim == 3 and img.shape[2] == 4:
        # A cover drawn as boxes on a transparent page: put it on white paper, not black.
        a = img[..., 3:].astype("float32") / 255
        img = (img[..., :3] * a + 255 * (1 - a)).astype("uint8")
    cv2.imwrite(str(pub / "cover.webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 85])
    h, w = img.shape[:2]
    return {"image": f"manuals/{pub.name}/cover.webp", "width": w, "height": h}


if __name__ == "__main__":
    main()
