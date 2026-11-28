import Link from "next/link";
import { KILL_CHAIN_STAGES } from "./ftd/KillChainSpine";

const deepDives = [
  {
    slug: "frontier-threat-defense-kill-chain",
    title: "The AI Attack Kill Chain",
    blurb:
      "A real frontier-AI agent intrusion (~700 autonomous agents, no human operator) broken into ten stages, with the control that stops it at each one.",
  },
  {
    slug: "frontier-threat-defense-program-strategy",
    title: "The Program Strategy",
    blurb:
      "A full Frontier Threat Defense program: scope, controls, ownership, and a tight executive metric set that proves it is working.",
  },
] as const;

/**
 * Featured work on the home page: the Frontier Threat Defense story, on an
 * inverted ink band so it reads as the one piece to start with.
 */
export default function FrontierThreatDefense() {
  return (
    <section
      id="featured-work"
      aria-labelledby="featured-work-title"
      data-track-section="Featured work: Frontier Threat Defense"
      className="theme-ink scroll-mt-16"
    >
      <div className="page-container section section-grid">
        <div className="section-head">
          <p className="t-label">Featured work</p>
          <h2 id="featured-work-title" className="t-h2 mt-3">
            Frontier Threat Defense
          </h2>
          <p className="t-lede mt-5 max-w-[24ch]">Defending against adversaries that attack with AI.</p>
          <div className="mt-8">
            <Link
              href="/frontier-threat-defense"
              className="btn btn-primary"
              data-track="cta"
              data-track-location="featured-work"
              data-track-action="ftd"
            >
              Read the full story
            </Link>
          </div>
        </div>

        <div className="min-w-0">
          <p className="measure">
            A new class of attacker runs as a fleet of autonomous AI agents and moves at machine speed. I wrote the
            whole story as one piece: the problem, the strategy, the defences, a real intrusion walked stage by stage,
            the pattern that connects it to a wave of other attacks, and the plan to close the gap. Two cited, fully
            interactive documents sit underneath it.
          </p>

          <h3 id="featured-work-stages" className="t-h4 mt-10">
            Ten stages, ten places to stop it
          </h3>
          <ol className="mt-4 border-t border-rule sm:columns-2 sm:gap-x-10" aria-labelledby="featured-work-stages">
            {KILL_CHAIN_STAGES.map((stage) => (
              <li key={stage.n} className="t-ui flex break-inside-avoid gap-3 border-b border-rule py-2.5 text-ink">
                <span className="w-6 shrink-0 font-semibold tabular-nums text-seal" aria-hidden="true">
                  {stage.n}
                </span>
                <span>{stage.title}</span>
              </li>
            ))}
          </ol>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {deepDives.map((doc) => (
              <article
                key={doc.slug}
                className="relative rounded-[var(--radius-lg)] border border-rule p-5 transition-colors hover:border-rule-strong"
              >
                <h3 className="t-h4">
                  <Link href={`/ai/${doc.slug}`} className="link-quiet after:absolute after:inset-0 after:content-['']">
                    {doc.title}
                  </Link>
                </h3>
                <p className="t-small mt-2 text-ink-muted">{doc.blurb}</p>
                <p className="t-meta mt-4">Interactive, cited document</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
