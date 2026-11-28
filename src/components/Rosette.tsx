/**
 * The guilloche seal: the one decorative element on the site, after the
 * fine-line rosettes printed on passports, certificates and banknotes to make
 * them hard to forge. Three bands of rotated curves, each its own SVG layer so
 * the load animation (globals.css, .rosette) only rotates composited layers.
 *
 * Inline SVG on purpose: it is not an LCP candidate and costs no request. The
 * curves are precomputed into a few <path> elements (a handful of DOM nodes
 * instead of hundreds), split into strands so overlapping lines still build up
 * the darker interference bands of real guilloche.
 */

const fmt = (n: number) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? "0" : String(v);
};

/** `count` ellipses (rx, ry) centred on the origin, rotated evenly, as `strands` path strings. */
function rotatedEllipses(rx: number, ry: number, count: number, strands: number): string[] {
  const out: string[][] = Array.from({ length: strands }, () => []);
  for (let i = 0; i < count; i++) {
    const deg = (360 / count) * i;
    const rad = (deg * Math.PI) / 180;
    const x = rx * Math.cos(rad);
    const y = rx * Math.sin(rad);
    const arc = `A${rx} ${ry} ${fmt(deg)} 1 0`;
    out[i % strands].push(`M${fmt(x)} ${fmt(y)}${arc} ${fmt(-x)} ${fmt(-y)}${arc} ${fmt(x)} ${fmt(y)}`);
  }
  return out.map((parts) => parts.join(""));
}

/** `count` circles of radius r whose centres sit evenly on a circle of radius d. */
function orbitingCircles(d: number, r: number, count: number, strands: number): string[] {
  const out: string[][] = Array.from({ length: strands }, () => []);
  for (let i = 0; i < count; i++) {
    const rad = ((360 / count) * i * Math.PI) / 180;
    const cx = d * Math.sin(rad);
    const cy = -d * Math.cos(rad);
    const arc = `A${r} ${r} 0 1 0`;
    out[i % strands].push(`M${fmt(cx + r)} ${fmt(cy)}${arc} ${fmt(cx - r)} ${fmt(cy)}${arc} ${fmt(cx + r)} ${fmt(cy)}`);
  }
  return out.map((parts) => parts.join(""));
}

const OUTER = rotatedEllipses(192, 122, 96, 8);
const MIDDLE = orbitingCircles(74, 44, 60, 6);
const INNER = rotatedEllipses(27, 9, 24, 2);

const svgProps = {
  viewBox: "-200 -200 400 400",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 0.55,
  "aria-hidden": true,
  focusable: false,
} as const;

function Strands({ paths }: { paths: string[] }) {
  return (
    <>
      {paths.map((d, i) => (
        <path key={i} d={d} vectorEffect="non-scaling-stroke" />
      ))}
    </>
  );
}

export default function Rosette({ className = "" }: { className?: string }) {
  return (
    <div className={`rosette ${className}`} aria-hidden="true">
      {/* Outer band: long ellipses, turning clockwise into register. */}
      <svg {...svgProps} className="rosette-cw" strokeOpacity={0.55}>
        <Strands paths={OUTER} />
      </svg>

      {/* Middle band: orbiting circles, turning the other way. */}
      <svg {...svgProps} className="rosette-ccw" strokeOpacity={0.6}>
        <Strands paths={MIDDLE} />
      </svg>

      {/* Inner rosette and the frame rings stay still. */}
      <svg {...svgProps} strokeOpacity={0.85}>
        <Strands paths={INNER} />
        <circle r="198" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle r="194" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        <circle r="124" strokeWidth="0.5" strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
        <circle r="2.5" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}
