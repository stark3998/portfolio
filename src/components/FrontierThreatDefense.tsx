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
 * Frontier Threat Defense on the home page: the long-form piece on defending against attackers
 * that use AI, on a quiet mist panel. The ten stages are a real sequence, so they are numbered.
 */
export default function FrontierThreatDefense() {
  return (
    <section
      id="frontier-threat-defense"
      aria-labelledby="ftd-title"
      data-track-section="Frontier Threat Defense"
      className="page-container section"
    >
      <div className="inset grid gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
        <div className="lg:col-span-5">
          <h2 id="ftd-title" className="t-h2">
            Frontier Threat Defense
          </h2>
          <p className="t-lede mt-4 max-w-[26ch] text-ink-muted">Defending against adversaries that attack with AI.</p>
          <p className="t-small mt-6 max-w-[48ch]">
            A new class of attacker runs as a fleet of autonomous AI agents and moves at machine speed. I wrote the
            whole story as one piece: the problem, the strategy, the defences, a real intrusion walked stage by stage,
            and the plan to close the gap. Two cited, interactive documents sit underneath it.
          </p>
          <div className="mt-8">
            <Link
              href="/frontier-threat-defense"
              className="btn btn-primary"
              data-track="cta"
              data-track-location="ftd"
              data-track-action="ftd"
            >
              Read the full story
            </Link>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <h3 id="ftd-stages" className="t-h4">
            Ten stages, ten places to stop it
          </h3>
          <ol className="mt-4 sm:columns-2 sm:gap-x-8" aria-labelledby="ftd-stages">
            {KILL_CHAIN_STAGES.map((stage) => (
              <li
                key={stage.n}
                className="t-small flex break-inside-avoid gap-3 border-t border-rule py-2.5 text-ink first:border-t-0 sm:[&:nth-child(6)]:border-t-0"
              >
                <span className="w-6 shrink-0 font-semibold tabular-nums text-seal" aria-hidden="true">
                  {Number(stage.n)}
                </span>
                <span>{stage.title}</span>
              </li>
            ))}
          </ol>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {deepDives.map((doc) => (
              <li key={doc.slug}>
                <article className="post-card h-full p-5">
                  <h4 className="t-h4">
                    <Link href={`/ai/${doc.slug}`} className="card-link card-title">
                      {doc.title}
                    </Link>
                  </h4>
                  <p className="t-small mt-2 text-ink-muted">{doc.blurb}</p>
                  <p className="t-meta mt-3">Interactive, cited document</p>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
