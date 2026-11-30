"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * A term in running text that opens the drawer with the same id. It is a link to the full page, so it
 * still works without scripts, and a modified click opens that page in a new tab.
 */
export function DrawerTrigger({ id, href, children }: { id: string; href: string; children: ReactNode }) {
  const open = (e: MouseEvent) => {
    const drawer = document.getElementById(id) as HTMLDialogElement | null;
    if (!drawer || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    drawer.showModal();
  };
  return <a href={href} className="drawer-term" aria-haspopup="dialog" onClick={open}>{children}</a>;
}

/**
 * A panel that slides in from the right. A modal <dialog>, so the browser handles Escape, keeps focus
 * inside and returns it to the trigger. The content is in the static page whether or not it is open.
 * Place it outside paragraphs.
 */
export function Drawer({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: ReactNode }) {
  return (
    // A click on the dialog element itself is a click on the backdrop: the panel inside covers the rest.
    <dialog id={id} className="drawer" aria-labelledby={`${id}-title`} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="drawer-panel">
        <header className="drawer-bar">
          <span className="kicker">{kicker}</span>
          <form method="dialog"><button className="drawer-close">Close</button></form>
        </header>
        <div className="drawer-body">
          <h2 id={`${id}-title`}>{title}</h2>
          {children}
        </div>
      </div>
    </dialog>
  );
}
