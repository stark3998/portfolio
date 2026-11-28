import Breadcrumbs from "./Breadcrumbs";
import { ExternalMark } from "./ExternalMark";

/** Page chrome above an AI artifact: where you are, what it is, and the standalone original. */
export function ArtifactHeader({
  title,
  description,
  src,
  srcLabel = "Open in a new tab",
}: {
  title: string;
  description?: string;
  src?: string;
  srcLabel?: string;
}) {
  return (
    <div className="page-container pb-8 pt-8 sm:pt-10">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "AI", href: "/ai" }, { name: title }]} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="max-w-3xl">
          <h1 className="t-h1 text-[clamp(1.875rem,1.4rem+2vw,2.75rem)]">{title}</h1>
          {description ? <p className="mt-4 measure text-ink-muted">{description}</p> : null}
        </div>
        {src ? (
          <a href={src} target="_blank" rel="noopener" className="btn btn-secondary">
            {srcLabel}
            <ExternalMark />
          </a>
        ) : null}
      </div>
    </div>
  );
}
