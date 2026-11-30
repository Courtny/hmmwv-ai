/**
 * The grille glyph in 1px outline, redrawn from hmmwvai-logo-stroke.svg for its header size: one unit is
 * one pixel and the straight lines sit on half units, so each stroke fills exactly one pixel and the seven
 * slots stay even. Show it at 98 by 26. Drawn in the current text color.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} width="98" height="26" viewBox="0 0 98 26" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true" focusable="false">
      <rect x=".5" y=".5" width="97" height="25" />
      {[11, 87].map((cx) => <circle key={cx} cx={cx} cy="12" r="6.5" />)}
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={22.5 + i * 8} y="5.5" width="5" height="15" rx="2.5" />)}
    </svg>
  );
}
