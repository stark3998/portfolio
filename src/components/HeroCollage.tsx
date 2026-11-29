/* eslint-disable @next/next/no-img-element -- static, pre-sized WebP from public/work with its own srcset (the image optimizer is off). */
import { WORK, WORK_SHOTS, workSrcSet, type WorkItem } from "@/lib/work";

/** The rendered width of each shot in the collage (wide screens only), for the browser's pick from the srcset. */
const SIZES = { desktop: "24rem", phone: "10rem" } as const;

function Shot({ item }: { item: WorkItem }) {
  const { kind } = item.shot;
  return (
    <img
      src={`/work/${item.id}-${WORK_SHOTS[kind].widths[0]}.webp`}
      srcSet={workSrcSet(item)}
      sizes={SIZES[kind]}
      width={WORK_SHOTS[kind].width}
      height={WORK_SHOTS[kind].height}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * The three apps, side by side beside the name on wide screens: the desktop shot behind, the two
 * phones in front. A picture of the projects, not a way into them: the project cards further down carry the
 * names, the descriptions and the links (and the shared-element names of the card-to-/work morph,
 * so nothing here morphs). Hidden from assistive technology, and not loaded on small screens
 * (display: none and lazy loading).
 */
export function HeroCollage() {
  const desktop = WORK.find((item) => item.shot.kind === "desktop");
  const phones = WORK.filter((item) => item.shot.kind === "phone").slice(0, 2);
  if (!desktop || phones.length < 2) return null;
  return (
    <div aria-hidden="true" className="hero-collage">
      <div className="hero-collage-desktop">
        <Shot item={desktop} />
      </div>
      {phones.map((item, index) => (
        <div key={item.id} className={`hero-collage-phone hero-collage-phone-${index + 1}`}>
          <div className="device">
            <Shot item={item} />
          </div>
        </div>
      ))}
    </div>
  );
}
