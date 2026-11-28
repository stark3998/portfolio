/* eslint-disable @next/next/no-img-element -- static, pre-sized WebP from public/work with its own srcset (the image optimizer is off). */
import { Morph } from "./Morph";
import { WORK_IMAGE_SIZE, workSrc, workSrcSet, type WorkItem } from "@/lib/work";

/**
 * A work screenshot in its mat, with the live address under it. The screenshot is one end of the
 * card-to-/work morph; below the fold it rises into place as it scrolls in (.reveal).
 */
export function WorkShot({
  item,
  sizes,
  eager = false,
  priority = false,
  reveal = true,
}: {
  item: WorkItem;
  sizes: string;
  /**
   * Load at once (/work). Not lazy also lets React wait for the image before a page transition
   * captures it, so the screenshot a card morphs into is never blank.
   */
  eager?: boolean;
  /** The page's largest paint: fetch it first. */
  priority?: boolean;
  reveal?: boolean;
}) {
  return (
    <div className="rounded-[calc(var(--radius-xl)-6px)] bg-mist p-2.5 sm:p-3">
      <Morph kind="work" part="shot" id={item.id}>
        <div className={`work-shot ${reveal ? "reveal" : ""}`}>
          <img
            src={workSrc(item.id)}
            srcSet={workSrcSet(item.id)}
            sizes={sizes}
            width={WORK_IMAGE_SIZE.width}
            height={WORK_IMAGE_SIZE.height}
            alt={item.image.alt}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding={eager ? undefined : "async"}
          />
        </div>
      </Morph>
      <p className="t-meta mt-2.5 flex items-center gap-2 px-1 text-[0.8125rem]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-seal" />
        <span className="sr-only">Live at </span>
        {new URL(item.url).host}
      </p>
    </div>
  );
}
