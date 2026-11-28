import Link from "next/link";
import IdentityStrip from "./IdentityStrip";
import ProofPoints from "./ProofPoints";
import { PERSON_NAME } from "@/lib/profile";

/**
 * Home hero: the name as the page's only H1 and one line on what Jatin does, then the identity
 * strip (role, place, follow links) and four proof points. Server-rendered and static: the name
 * and the line are visible on first paint, with no script and no animation.
 */
export default function Hero() {
  return (
    <section aria-labelledby="hero-title" className="page-container pb-6 pt-14 sm:pt-20 lg:pt-28">
      <h1 id="hero-title" className="t-display">
        {PERSON_NAME}
      </h1>
      <p className="mt-6 max-w-[30ch] text-[clamp(1.375rem,1.1rem+1.25vw,2.125rem)] font-[450] leading-[1.25] tracking-[-0.022em] text-ink-muted sm:mt-8">
        I secure enterprise AI and modernize identity on Microsoft Entra, and write about both.
      </p>
      <div className="mt-8 flex flex-wrap gap-3 sm:mt-10">
        <Link href="/blog" className="btn btn-primary" data-track="cta" data-track-location="hero" data-track-action="writing">
          Read the writing
        </Link>
        <Link href="/work" className="btn btn-secondary" data-track="cta" data-track-location="hero" data-track-action="work">
          See the work
        </Link>
      </div>

      <IdentityStrip className="mt-14 sm:mt-20" />
      <ProofPoints className="mt-10 px-1 sm:mt-12" />
    </section>
  );
}
