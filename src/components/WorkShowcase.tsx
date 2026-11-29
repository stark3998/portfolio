import Link from "next/link";
import { SectionHead } from "./SectionHead";
import { WorkCard } from "./WorkCard";
import { WORK } from "@/lib/work";

/** The home page's projects: the three apps as cards (the day job is "What I work on", above). */
export default function WorkShowcase() {
  return (
    <section id="work" aria-labelledby="work-title" data-track-section="Work" className="page-container section">
      <SectionHead
        id="work-title"
        title="Projects"
        intro="Three apps I built and run on Azure Container Apps."
        aside={
          <Link href="/work" className="link-seal">
            All projects in detail
          </Link>
        }
      />
      <div className="mt-10 grid gap-6 lg:grid-cols-3 lg:gap-5 xl:gap-6">
        {WORK.map((item) => (
          <WorkCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
