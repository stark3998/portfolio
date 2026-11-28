import Image from "next/image";
import Link from "next/link";
import { Morph } from "./Morph";
import { MorphLink } from "./MorphLink";
import { formatPostDate, type PostSummary } from "@/lib/post-display";
import { primaryTopic } from "@/lib/topics";
import { morphType } from "@/lib/transitions";

function PostMeta({ post }: { post: PostSummary }) {
  return (
    <p className="t-meta flex flex-wrap gap-x-4 gap-y-1">
      <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
      {post.readingTimeMinutes ? <span>{post.readingTimeMinutes} min read</span> : null}
    </p>
  );
}

function TopicLink({ post }: { post: PostSummary }) {
  const topic = primaryTopic(post);
  if (!topic) return null;
  return (
    <Link href={`/topics/${topic.id}`} className="above-card-link tag hover:text-ink">
      {topic.name}
    </Link>
  );
}

/**
 * A post as a card. The title links to the post (the whole card is the target). One element
 * travels to the article when it opens: the hero image when the card shows one (it lands on the
 * article's hero; a title travelling too would cross it, since the card has the image above the
 * title and the article the other way round), otherwise the title.
 *
 * - feature: the lead post, with its hero image when it has a real one: above the text
 *   ("stacked", in a column) or beside it on wide screens ("split", text first on phones)
 * - card: everything else
 */
export function PostCard({
  post,
  variant = "card",
  layout = "stacked",
  headingLevel = 3,
  imagePriority = false,
}: {
  post: PostSummary;
  variant?: "feature" | "card";
  layout?: "stacked" | "split";
  headingLevel?: 2 | 3;
  /** The image is the page's largest paint: fetch it first. */
  imagePriority?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = `/blog/${post.slug}`;
  const morph = morphType("post", post.slug);
  const hero = variant === "feature" ? post.heroImage : undefined;
  const feature = variant === "feature";
  const split = feature && hero && layout === "split";
  const heading = (
    <Heading
      className={`mt-2.5 ${
        feature ? "text-[clamp(1.375rem,1.15rem+0.9vw,1.875rem)] font-bold leading-[1.15] tracking-[-0.028em]" : "t-h3"
      }`}
    >
      <MorphLink href={href} morph={morph} className="card-link card-title">
        {post.title}
      </MorphLink>
    </Heading>
  );

  return (
    <article
      className={`post-card flex h-full overflow-hidden ${split ? "flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : "flex-col"} ${
        feature && hero ? "" : "p-5 sm:p-6"
      }`}
    >
      {hero ? (
        <Morph kind="post" part="hero" id={post.slug}>
          <div
            className={`overflow-hidden bg-mist ${
              split ? "order-2 border-t border-rule lg:border-l lg:border-t-0" : "border-b border-rule"
            }`}
          >
            <Image
              src={hero.url}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
              sizes="(min-width: 1024px) 40rem, calc(100vw - 2.5rem)"
              loading={imagePriority ? "eager" : "lazy"}
              fetchPriority={imagePriority ? "high" : undefined}
              className={`aspect-[3/2] h-auto w-full object-cover ${split ? "lg:h-full" : ""}`}
            />
          </div>
        </Morph>
      ) : null}
      <div className={`flex flex-1 flex-col ${hero ? "p-5 sm:p-7" : ""} ${split ? "order-1 lg:justify-center lg:p-9" : ""}`}>
        <PostMeta post={post} />
        {hero ? (
          heading
        ) : (
          <Morph kind="post" part="title" id={post.slug}>
            {heading}
          </Morph>
        )}
        {post.excerpt ? (
          <p className={`mt-3 text-ink-muted ${feature ? "" : "t-small line-clamp-3"}`}>{post.excerpt}</p>
        ) : null}
        <div className="mt-auto pt-5">
          <TopicLink post={post} />
        </div>
      </div>
    </article>
  );
}
