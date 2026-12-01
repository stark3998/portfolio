/* eslint-disable @next/next/no-img-element -- post media with its own srcset (the image optimizer is off). */
import type { HeroImage, ImageVariant } from "@/lib/blog-types";
import { srcSetOf } from "@/lib/post-display";

/**
 * A post's image (the hero on its article and on its card) as a plain <img>: the full-size master
 * as src, the width variants Blog Writer lists for it as srcset, and the size it is shown at as
 * sizes, so each device loads the narrowest file sharp enough for it. next/image would hand every
 * device the master: the image optimizer is off (next.config.ts), so its sizes chose nothing.
 */
export function PostImage({
  image,
  variants,
  sizes,
  priority = false,
  className,
}: {
  image: HeroImage;
  /** The image's renditions, narrowest first (BlogPostMeta.imageVariants), when it has any. */
  variants?: readonly ImageVariant[];
  /** The rendered width, for the browser's pick from the srcset. */
  sizes: string;
  /** The page's largest paint: load at once and fetch first. Otherwise it loads as it nears the screen. */
  priority?: boolean;
  className?: string;
}) {
  const srcSet = srcSetOf(variants);
  return (
    <img
      src={image.url}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={image.width}
      height={image.height}
      alt={image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
