import { PAPERS } from "@/lib/profile";

/** The papers and chapters: title (linked to the published version when there is one), venue and status, with the abstract on /about. */
export function PublicationList({ abstracts = false }: { abstracts?: boolean }) {
  return (
    <ol className="ruled-list">
      {PAPERS.map((paper) => (
        <li key={paper.title} className="py-4 first:pt-0">
          <p className="t-ui font-semibold leading-snug text-ink">
            {paper.url ? (
              <a href={paper.url} className="link">
                {paper.title}
              </a>
            ) : (
              paper.title
            )}
          </p>
          <p className="t-meta mt-1 flex flex-wrap gap-x-3">
            <span>{paper.venue}</span>
            <span>{paper.status}</span>
          </p>
          {abstracts ? <p className="t-small mt-2 measure text-ink-muted">{paper.abstract}</p> : null}
        </li>
      ))}
    </ol>
  );
}
