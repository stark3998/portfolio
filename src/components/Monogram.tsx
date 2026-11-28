/**
 * The monogram (on /about and in the author box), inside a ring of guilloche microprint: the fine rotated
 * curves printed on passports and certificates, kept from the site's earlier "Credential" design
 * as its one ornament. Precomputed into a single path; decorative.
 */
const fmt = (n: number) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? "0" : String(v);
};

/** `count` ellipses (rx, ry) centred on the origin, rotated evenly, as one path. */
function rotatedEllipses(rx: number, ry: number, count: number): string {
  let d = "";
  for (let i = 0; i < count; i++) {
    const deg = (360 / count) * i;
    const rad = (deg * Math.PI) / 180;
    const x = rx * Math.cos(rad);
    const y = rx * Math.sin(rad);
    const arc = `A${rx} ${ry} ${fmt(deg)} 1 0`;
    d += `M${fmt(x)} ${fmt(y)}${arc} ${fmt(-x)} ${fmt(-y)}${arc} ${fmt(x)} ${fmt(y)}`;
  }
  return d;
}

const RING = rotatedEllipses(188, 132, 36);

export function Monogram({ initials = "JM" }: { initials?: string }) {
  return (
    <span className="monogram" aria-hidden="true">
      <svg viewBox="-200 -200 400 400" fill="none" stroke="currentColor" focusable="false">
        <path d={RING} strokeWidth={0.5} strokeOpacity={0.55} vectorEffect="non-scaling-stroke" />
        <circle r="197" strokeWidth={0.9} strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
      </svg>
      <span>{initials}</span>
    </span>
  );
}
