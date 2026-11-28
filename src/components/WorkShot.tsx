/* eslint-disable @next/next/no-img-element -- static, pre-sized WebP from public/work with its own srcset (the image optimizer is off). */
import { Morph } from "./Morph";
import { WORK_SHOTS, displayHost, workSrc, workSrcSet, type WorkItem } from "@/lib/work";

export type WorkShotLayout = "card" | "page";

/** The rendered width of the screenshot, for the browser's pick from the srcset. */
const SIZES: Record<WorkItem["shot"]["kind"], Record<WorkShotLayout, string>> = {
  desktop: {
    card: "(min-width: 1024px) 340px, (min-width: 640px) 560px, calc(100vw - 4rem)",
    page: "(min-width: 1200px) 640px, (min-width: 1024px) 56vw, calc(100vw - 2.5rem)",
  },
  phone: {
    card: "(min-width: 1024px) 130px, (min-width: 640px) 230px, 38vw",
    page: "(min-width: 640px) 260px, 190px",
  },
};

/**
 * A work screenshot. On a card it fills the top of the card, clipped to its corners (the card says
 * the live address); on /work it sits in a mist mat with the live address under it. The
 * screenshot is one end of the card-to-/work morph; below the fold it rises into place as it
 * scrolls in (.reveal).
 *
 * A desktop shot fills its frame. A phone shot stands in a CSS-drawn phone (globals.css, .device):
 * on a card the phone rises from the bottom edge of a stage the size of a desktop shot and shows
 * the top of its screen; on /work it stands whole. What travels between the two is the phone with
 * room for its shadow (.device-crop), cut at the stage's edge on the card: both ends start at the
 * top of the phone, so the morph reads as the phone lifting out of the card.
 */
export function WorkShot({
  item,
  layout,
  eager = false,
  priority = false,
  reveal = true,
}: {
  item: WorkItem;
  /** A home card, or the app's section on /work. */
  layout: WorkShotLayout;
  /**
   * Load at once (/work). Not lazy also lets React wait for the image before a page transition
   * captures it, so the screenshot a card morphs into is never blank.
   */
  eager?: boolean;
  /** The page's largest paint: fetch it first. */
  priority?: boolean;
  reveal?: boolean;
}) {
  const { kind } = item.shot;
  const image = (
    <img
      src={workSrc(item)}
      srcSet={workSrcSet(item)}
      sizes={SIZES[kind][layout]}
      width={WORK_SHOTS[kind].width}
      height={WORK_SHOTS[kind].height}
      alt={item.shot.alt}
      loading={eager ? "eager" : "lazy"}
      // The page's largest paint first; the other screenshots /work loads at once (so the sections a
      // card morphs into are never blank) wait behind it.
      fetchPriority={priority ? "high" : eager ? "low" : undefined}
      decoding={eager ? undefined : "async"}
    />
  );

  const card = layout === "card";
  return (
    // On a card the frame is concentric with the card's corners: 22 px radius less its 8 px padding.
    <div className={card ? "overflow-clip rounded-[calc(var(--radius-xl)-8px)] bg-mist" : "rounded-[calc(var(--radius-xl)-6px)] bg-mist p-2.5 sm:p-3"}>
      {kind === "phone" ? (
        <div className={`work-stage work-stage-${layout}`}>
          <Morph kind="work" part="shot" id={item.id}>
            <div className={`device-crop ${reveal ? "reveal" : ""}`}>
              <div className="device">{image}</div>
            </div>
          </Morph>
        </div>
      ) : (
        <Morph kind="work" part="shot" id={item.id}>
          <div className={`work-shot ${reveal ? "reveal" : ""}`}>{image}</div>
        </Morph>
      )}
      {card ? null : (
        <p className="t-meta mt-2.5 flex items-center gap-2 px-1">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-seal" />
          <span className="sr-only">Live at </span>
          {displayHost(item.url)}
        </p>
      )}
    </div>
  );
}
