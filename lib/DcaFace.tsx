import { DCA_FACE_PINVIEW, DCA_PINS } from "./dca";

/** Width of the frame the 32-22 coordinates were read in; the socket face is the pin face flipped about its centre. */
const W = 1050;
const R = 34;

/**
 * The DCA as you see it on the truck: socket face, cap off, key at 12 o'clock. Wired pins are filled
 * and carry their wire number; S and T get a vermilion triangle.
 */
export function DcaFace() {
  const wired = new Map(DCA_PINS.map((p) => [p.pin, p]));
  const pins = Object.entries(DCA_FACE_PINVIEW).map(([pin, [x, y]]) => ({ pin, x: W - x, y, w: wired.get(pin) }));
  const startPins = new Set(["S", "T"]);
  return (
    <svg viewBox="0 -30 1050 1130" role="img" aria-labelledby="dca-face-t dca-face-d" style={{ width: "100%", maxWidth: 560, height: "auto", display: "block" }}>
      <title id="dca-face-t">DCA socket face, key at 12 o&apos;clock</title>
      <desc id="dca-face-d">
        The 54 socket positions of the STE/ICE-R diagnostic connector as seen looking into the vehicle receptacle. S is the outermost socket at about 3 o&apos;clock; T is the next socket in, on the same row.
        Wired pins: {DCA_PINS.map((p) => `${p.pin} (${p.wire})`).join(", ")}.
      </desc>
      {/* shell and key */}
      <circle cx={525} cy={555} r={515} fill="none" stroke="currentColor" strokeWidth={3} />
      <rect x={500} y={22} width={50} height={40} fill="var(--paper, #F4F1EA)" stroke="currentColor" strokeWidth={3} />
      <text x={525} y={16} textAnchor="middle" fontSize={26} fontFamily="var(--mono)" fill="currentColor">KEY</text>
      {pins.map(({ pin, x, y, w }) => (
        <g key={pin}>
          <circle cx={x} cy={y} r={R} fill={w ? "currentColor" : "none"} stroke="currentColor" strokeWidth={w ? 0 : 2} opacity={w ? 1 : 0.55} />
          <text x={x} y={w ? y + 2 : y + 10} textAnchor="middle" fontSize={w ? 24 : 28} fontFamily="var(--mono)" fill={w ? "var(--paper, #F4F1EA)" : "currentColor"} opacity={w ? 1 : 0.7}>{pin}</text>
          {w && <text x={x} y={y + 24} textAnchor="middle" fontSize={15} fontFamily="var(--mono)" fill="var(--paper, #F4F1EA)">{w.wire}</text>}
          {startPins.has(pin) && <path d={`M ${x} ${y - R - 8} l -14 -24 h 28 z`} fill="#FF3A06" />}
        </g>
      ))}
    </svg>
  );
}
