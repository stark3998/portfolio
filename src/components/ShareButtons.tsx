import { ExternalMark } from "./ExternalMark";
import { CopyLinkButton } from "./CopyLinkButton";

/**
 * Share links for an article: plain links to LinkedIn and X (no script, no third-party widget)
 * and a small client island that copies the URL.
 */
export function ShareButtons({ title, url }: { title: string; url: string }) {
  const links = [
    {
      id: "linkedin",
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      id: "x",
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <p className="t-label" id="share-label">
        Share this article
      </p>
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-labelledby="share-label">
        {links.map((link) => (
          <li key={link.id}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="link t-ui inline-flex min-h-11 items-center font-semibold"
              data-track="event"
              data-track-name="blog_shared"
              data-track-label={link.id}
            >
              {link.label}
              <ExternalMark />
            </a>
          </li>
        ))}
        <li>
          <CopyLinkButton url={url} />
        </li>
      </ul>
    </div>
  );
}
