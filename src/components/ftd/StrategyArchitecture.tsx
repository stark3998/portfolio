import { Cite, TechDetail } from "./FtdPrimitives";

const domains = [
  {
    id: "D1",
    title: "Exposure management",
    benefit: "Validate control efficacy against attacks; simulate real-world approaches.",
    doWhat: [
      "Enumerate the AI estate — discovery first, self-declaration last",
      "Prove controls by exercise, not inspection",
      "Map blast radius before we need it, not during an incident",
    ],
    outcomes: [
      "% of AI assets and machine identities discovered and reconciled",
      "% of priority controls validated by simulated attack",
      "% of crown-jewel repositories with a mapped blast radius",
    ],
    tech: "Adversarial exposure validation (AEV) against the agentic technique set, an identity graph over machine identities, and automated IT/OT/cloud inventory pulled from the exposure platform. Discovery precedes the registry because a self-declared inventory misses exactly the assets an adversary looks for.",
    citeIds: ["coverage"],
  },
  {
    id: "D2",
    title: "Adversary management & threat intelligence",
    benefit: "Understand adversary tactics; anticipate attacks against the organisation.",
    doWhat: [
      "Anchor the technique scope externally — four adversary classes, not internal opinion",
      "Convert every scenario into a detection requirement with a named owner",
      "Harden the processes deepfakes actually target — password reset, suppliers, payments",
    ],
    outcomes: [
      "% of high-risk processes hardened against deepfake impersonation",
      "% of priority scenarios converted to a requirement with an owner",
      "% of AI-relevant techniques with a named telemetry source",
    ],
    tech: "Deepfake-enabled social engineering is the highest-prevalence real AI attack — 41% of organisations on audio calls, 35% on video — so the SOP-hardening work is the counterweight to an otherwise infrastructure-heavy programme.",
    citeIds: ["deepfake"],
  },
  {
    id: "D3",
    title: "Adversary disruption",
    benefit: "Misdirect and delay the adversary; raise attacker cost; increase detection.",
    doWhat: [
      "Place deception where an agent reaches it first — buy paid or self-hosted tokens",
      "Make a stolen machine identity worthless in ten minutes — named authority, rehearsed",
      "Sell it on signal, not delay — the delay benefit does not hold against agents",
    ],
    outcomes: [
      "% of crown-jewel environments with deception coverage",
      "% of machine-identity classes revocable within ten minutes",
      "% of incidents first surfaced by a disruption control",
    ],
    tech: "Deception is the one control that works better against agents than people: across 21 models every one took the bait at ~78% versus 37% for humans. So the strategy shifts from misdirection-and-delay to detection — a decoy that pages on first touch.",
    citeIds: ["deception"],
  },
  {
    id: "D4",
    title: "Posture & policy management",
    benefit: "Validate correct configurations; harden devices and reduce attack surface.",
    doWhat: [
      "Bind declared agent scope to runtime enforcement — no product supplies this",
      "Isolate untrusted-input workloads by default — an isolation problem, not a filtering one",
      "Assess IT, OT and cloud posture continuously; begin macro- to microsegmentation",
    ],
    outcomes: [
      "% of production agents with declared scope enforced at runtime",
      "% of critical IT, OT and cloud assets under continuous posture assessment",
      "% of untrusted-input workloads under deny-by-default egress",
    ],
    tech: "The registry records which tools each agent may use, but nothing binds that record to enforcement — runtime scope enforcement is currently 0%. Deny-by-default egress must sit at a layer a compromised workload cannot edit.",
    citeIds: ["registry"],
  },
];

export default function StrategyArchitecture() {
  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {domains.map((d) => (
          <article key={d.id} className="surface flex h-full flex-col p-5">
            <p className="font-display text-sm font-semibold tabular-nums text-seal">{d.id}</p>
            <h4 className="t-h4 mt-1">{d.title}</h4>
            <p className="t-small mt-2 text-ink-muted">
              {d.benefit}
              <Cite ids={d.citeIds} />
            </p>
            <p className="t-label mt-4 font-semibold text-ink">What we do</p>
            <ul className="bullets t-small mt-1.5 text-ink-muted">
              {d.doWhat.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <p className="t-label mt-4 font-semibold text-ink">Outcomes we measure</p>
            <ul className="bullets t-small mt-1.5 text-ink-muted">
              {d.outcomes.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
            <div className="mt-auto">
              <TechDetail>
                <p>{d.tech}</p>
              </TechDetail>
            </div>
          </article>
        ))}
      </div>

      {/* The Foundation: the plinth the four domains stand on. */}
      <article className="surface mt-4 border-t-[3px] border-t-seal p-5 sm:p-6">
        <h4 className="t-h4 flex items-baseline gap-2">
          <span className="font-semibold text-seal">F</span>
          Foundation: managed services and capabilities
        </h4>
        <p className="t-small mt-2 measure text-ink-muted">
          Establish detection-engineering capacity and a lifecycle; stand up forensic capability independent of hosted
          guardrails; name accountable resolvers outside the defence team. This is the layer where the capability gaps
          sit (a temple is only as good as what holds it up), and the four domains are strictly additive to the
          prevention, detection and response already in place.
          <Cite ids={["additive", "notSub"]} />
        </p>
      </article>
    </div>
  );
}
