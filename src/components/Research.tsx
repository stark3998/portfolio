import Section from "./Section";
import { ExternalMark } from "./ExternalMark";
import { PAPERS, socialProfile } from "@/lib/profile";

export default function Research() {
  const youtube = socialProfile("youtube");

  return (
    <Section
      id="research"
      title="Research and talks"
      intro="Published with Springer, IEEE and CRC Press, covering cryptography, digital forensics, NLP, cloud computing and IoT."
      headExtra={
        <a
          href={youtube.href}
          target="_blank"
          rel="me noopener noreferrer"
          className="link-seal t-ui inline-flex items-center"
          data-track="social"
          data-track-platform="youtube"
          data-track-location="research"
        >
          Tutorials and talks on YouTube
          <ExternalMark />
        </a>
      }
    >
      <ol className="ruled-list border-y border-rule">
        {PAPERS.map((paper) => (
          <li key={paper.title} className="py-6">
            <article>
              <p className="t-meta">
                {paper.venue}
                <span className="ml-3 rounded-full border border-rule px-2 py-px text-xs font-medium">
                  {paper.status}
                </span>
              </p>
              <h3 className="t-h3 mt-2 max-w-[44ch]">{paper.title}</h3>
              <p className="t-small mt-2 measure text-ink-muted">{paper.abstract}</p>
            </article>
          </li>
        ))}
      </ol>
    </Section>
  );
}
