import Section from "./Section";
import { FOCUS_AREAS } from "@/lib/profile";

export default function About() {
  return (
    <Section id="about" title="What I work on">
      <p className="t-lede measure">
        Engineering Manager 2 and Enterprise AI Program Architect at Deloitte, specializing in AI security and
        governance, agentic systems, and Microsoft Entra ID identity modernization.
      </p>
      <p className="measure mt-5 text-ink-muted">
        I work across agentic threat detection, OWASP Agentic-AI-aligned governance frameworks, large-scale migration
        accelerators, and hybrid identity architecture for complex Azure estates.
      </p>

      <div className="mt-12 grid gap-x-10 gap-y-9 border-t border-rule pt-10 sm:grid-cols-2">
        {FOCUS_AREAS.map((area) => (
          <div key={area.title}>
            <h3 className="t-h3">{area.title}</h3>
            <p className="t-small mt-2 text-ink-muted">{area.description}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
