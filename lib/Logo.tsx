/**
 * The grille glyph, redrawn from hmmwvai-logo-solid.svg for its header size: one unit is one pixel and
 * every edge of the plate and slots lands on a whole pixel, so the seven slots and their gaps stay even.
 * Scaling the original artwork down put them between pixels. Show it at 98 by 26, or whole multiples.
 * Filled with the current text color; the lamps and slots are holes.
 */
const lamp = (cx: number) => `M${cx - 7} 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z`;
/** A 6 by 16 slot with round ends. */
const slot = (x: number) => `M${x} 8a3 3 0 0 1 6 0v10a3 3 0 0 1-6 0Z`;
const D = ["M0 0H98V26H0Z", lamp(11), ...Array.from({ length: 7 }, (_, i) => slot(22 + i * 8)), lamp(87)].join("");

export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} width="98" height="26" viewBox="0 0 98 26" fill="currentColor" aria-hidden="true" focusable="false">
      <path fillRule="evenodd" d={D} />
    </svg>
  );
}
