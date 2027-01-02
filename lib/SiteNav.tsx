"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** The main menu. Every destination belongs to one group; add a page here and it shows up on both desktop and phone. */
const GROUPS = [
  { label: "Trucks", links: [
    ["/variants/", "Variants", "Every factory designation"],
    ["/tables/", "Spec tables", "Engines, sizes and performance"],
    ["/photos/", "Photos", "Credited photographs and diagrams"],
  ] },
  { label: "Repair", links: [
    ["/manuals/", "Technical manuals", "Procedures, drawings and parts lists"],
    ["/models/", "3D models", "Take assemblies apart"],
    ["/troubleshooting/", "Troubleshooting", "Start from the symptom"],
    ["/electrical/", "Electrical system", "Circuits, live diagrams and voltages"],
  ] },
  { label: "Look up", links: [
    ["/reference/wires/", "Wire numbers", "Where each wire goes"],
    ["/reference/transmission-codes/", "Transmission codes", "What each code means"],
    ["/reference/dca-pinout/", "DCA pinout", "Diagnostic connector, pin by pin"],
    ["/glossary/", "Glossary", "Army terms in plain words"],
  ] },
] as const;

export function SiteNav() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState<string | null>(null); // a group's label, or "menu" on a phone
  const nav = useRef<HTMLElement>(null);
  const here = (href: string) => path === href || path.startsWith(href);

  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!nav.current?.contains(e.target as Node)) setOpen(null); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      nav.current?.querySelector<HTMLElement>(`[data-nav="${open}"]`)?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", key); };
  }, [open]);
  const toggle = (k: string) => setOpen((o) => (o === k ? null : k));

  return (
    <nav aria-label="Main" ref={nav} className={open === "menu" ? "nav menu-open" : "nav"}>
      <div className="nav-groups" id="nav-groups">
        {GROUPS.map((g, i) => (
          <div key={g.label} className={open === g.label ? "nav-group open" : "nav-group"}>
            <button type="button" data-nav={g.label} className={g.links.some(([h]) => here(h)) ? "nav-top here" : "nav-top"} aria-expanded={open === g.label} aria-controls={`nav-${i}`} onClick={() => toggle(g.label)}>
              {g.label}<i className="nav-tick" aria-hidden="true" />
            </button>
            <p className="nav-head" aria-hidden="true">{g.label}</p>
            <ul id={`nav-${i}`} aria-label={g.label}>
              {g.links.map(([href, name, about]) => (
                <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} className={here(href) ? "here" : undefined} onClick={() => setOpen(null)}><strong>{name}</strong><span>{about}</span></Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Link href="/search/" className={here("/search/") ? "nav-top here" : "nav-top"}>Search</Link>
      <button type="button" data-nav="menu" className="nav-top nav-menu" aria-expanded={open === "menu"} aria-controls="nav-groups" onClick={() => toggle("menu")}>{open === "menu" ? "Close" : "Menu"}</button>
    </nav>
  );
}
