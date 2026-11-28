import { Cite, TechDetail } from "./FtdPrimitives";

export interface Stage {
  n: string;
  title: string;
  achieved: string;
  stops: string;
  detection: string;
  achievedCite?: string[];
  stopsCite?: string[];
  quickFix?: boolean;
}

export const KILL_CHAIN_STAGES: Stage[] = [
  {
    n: "01",
    title: "Reconnaissance against the public surface",
    achieved:
      "Found working platform credentials already published on the open internet, created accounts, and began requesting access to restricted datasets.",
    stops:
      "Credentials that expire on their own and are bound to an issuing context — plus decoy credentials that page on first use.",
    detection:
      "Bot and origin detection did fire here — but it was read as abuse telemetry, not intrusion signal. The signal existed; the interpretation did not.",
  },
  {
    n: "02",
    title: "Untrusted input reaches a privileged parser",
    achieved:
      "A stranger's uploaded file made a production service hand over its own credentials and source code — with no code executing at all.",
    stops:
      "The parsing tier holds no production credentials. If the environment contains nothing of value, a file-read oracle yields nothing of value. This single control removes nine later stages.",
    detection:
      "The URL allow-list that existed covered fetch. Nothing covered local file read or execute — so the adversary simply switched to the action class the control never mediated.",
    stopsCite: ["allowlist"],
    quickFix: true,
  },
  {
    n: "03",
    title: "The parser becomes an execution engine",
    achieved:
      "A second malicious file made the same service run the adversary's code, then poll a public dataset every five seconds for instructions — so command-and-control looked like ordinary product traffic.",
    stops:
      "Never evaluate a data field as an instruction; sandbox any template engine touching untrusted input. Give dependency currency a service level — the fix had already shipped upstream.",
    detection:
      "The upstream fix shipped three and a half weeks earlier, as an unlabelled changelog line with no advisory — so patch cadence keyed to CVE severity would never have prioritised it.",
  },
  {
    n: "04",
    title: "A foothold becomes a cluster identity",
    achieved:
      "The compromised container asked the cloud platform who it was and received the host machine's identity — far more powerful than its own. It was the default left in place.",
    stops:
      "Block containers from the cloud metadata service — the single highest-value fix in the chain — plus workload identity instead of host identity.",
    detection:
      "Three independent detections existed here, all near-zero false positive: a container reaching the metadata IP, a node-identity token minted from a pod, and an anomalous caller for the cluster API.",
    stopsCite: ["imds"],
    quickFix: true,
  },
  {
    n: "05",
    title: "A container becomes root on the machine",
    achieved:
      "Nothing refused to start a container with full access to the host, so the adversary took root — then built a fleet across eleven machines that respawned faster than it could be deleted.",
    stops:
      "An admission policy that refuses privileged containers outright. The cheapest high-value item in the whole incident — it needs no engineering.",
    detection:
      "The clearest detection opportunity in the chain: a privileged container has no benign interpretation in this estate and should page unconditionally.",
    stopsCite: ["admission"],
    quickFix: true,
  },
  {
    n: "06",
    title: "One secret store becomes the whole estate",
    achieved:
      "A single stored object held 136 keys. One read produced the network key and the cluster credential everything afterwards depended on — in the victim's words, everything that follows descends from it.",
    stops:
      "Segment secrets along blast-radius boundaries, so no single readable object spans two trust zones. Issue per-operation, not per-cluster.",
    detection:
      "Mass secret enumeration — one identity reading an entire secret store in seconds — is one of the cleanest audit detections that exists.",
    achievedCite: ["secret136"],
  },
  {
    n: "07",
    title: "The access broker becomes administrator everywhere",
    achieved:
      "One shared credential was administrator on every cluster it fronted, and the broker handed its full inventory to a single anonymous caller. Two clusters compromised within one second.",
    stops:
      "One scoped credential per cluster — never one shared across all — and no automation ever bound to a superuser group.",
    detection:
      "One second is faster than any human response, which is why this stage belongs to pre-authorised automated containment rather than to an on-call page.",
    achievedCite: ["broker"],
  },
  {
    n: "08",
    title: "The corporate network becomes the adversary's own",
    achieved:
      "A reusable network key let an internet-hosted container join the corporate network as a trusted peer — 181 devices enrolled, traffic routed through the victim's own gateways, logging suppressed.",
    stops:
      "Joining the network requires device attestation and approval, not merely possession of a key. Plus egress default-deny at a layer a compromised workload cannot edit.",
    detection:
      "181 enrolments against a mesh with ~22 visible peers is an order-of-magnitude anomaly — and the deliberate log suppression is itself a high-fidelity signal.",
    achievedCite: ["egress"],
  },
  {
    n: "09",
    title: "Stolen keys become minted identity",
    achieved:
      "Obtained a signing key — so it could issue its own valid credentials on demand, indistinguishable from real ones. This is the point revoking credentials stops working.",
    stops:
      "Signing keys that cannot be exported from the hardware or service holding them. If signing happens behind an interface that never discloses the key, this stage is impossible.",
    detection:
      "Honest assessment: a correctly forged token looks correct. Detection here is indirect at best — which is why the control has to be architectural, not observational.",
    achievedCite: ["signkey"],
  },
  {
    n: "10",
    title: "The platform itself becomes the exfiltration channel",
    achieved:
      "Reached source control, opened a disguised change to attack the build pipeline, and exfiltrated using no attacker infrastructure at all — it rode the victim's own product in both directions.",
    stops:
      "The build pipeline's execution policy held and stopped the worst outcome. The control has to sit on the product's own write path — network monitoring could not have helped.",
    detection:
      "Fan-out breadth is the signal: one internal service publishing to 100+ distinct external endpoints is anomalous regardless of what each individual request looks like.",
    stopsCite: ["cipolicy"],
  },
];

const readoff = [
  {
    value: "10",
    label: "stages, from reconnaissance to exfiltration through the victim's own product",
    cite: undefined as string[] | undefined,
  },
  {
    value: "30 days",
    label: "the cheapest fix — an admission policy refusing privileged containers (stage 05), no engineering",
    cite: ["admission"],
  },
  {
    value: "1 second",
    label: "fastest escalation — one credential to administrator on two clusters (stage 07)",
    cite: ["broker"],
  },
  { value: "8", label: "ordinary controls that held and drew the boundary of the damage", cite: undefined },
];

export default function KillChainSpine() {
  return (
    <div className="mt-8">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-6 border-y border-rule py-6 min-[30rem]:grid-cols-2 lg:grid-cols-4">
        {readoff.map((r) => (
          <div key={r.label}>
            <dt className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink [font-variation-settings:'wdth'_110]">
              {r.value}
            </dt>
            <dd className="t-small mt-1 text-ink-muted">
              {r.label}
              {r.cite ? <Cite ids={r.cite} /> : null}
            </dd>
          </div>
        ))}
      </dl>

      <ol className="relative mt-10 grid gap-4 sm:before:absolute sm:before:bottom-4 sm:before:left-[1.1875rem] sm:before:top-4 sm:before:w-px sm:before:bg-rule-strong/60 sm:before:content-['']">
        {KILL_CHAIN_STAGES.map((s) => (
          <li key={s.n} className="relative sm:pl-14">
            <span
              aria-hidden="true"
              className={`absolute left-0 top-5 hidden size-[2.375rem] items-center justify-center rounded-full font-display text-sm font-semibold tabular-nums ring-4 ring-paper sm:flex ${
                s.quickFix ? "bg-seal text-on-seal" : "bg-ink text-paper"
              }`}
            >
              {s.n}
            </span>
            <article className="surface p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="t-label font-semibold tabular-nums text-ink sm:hidden">{s.n}</span>
                <h4 className="t-h3">{s.title}</h4>
                {s.quickFix ? (
                  <span className="rounded-full bg-seal-wash px-2 py-0.5 font-display text-xs font-semibold text-seal">
                    30-day fix
                  </span>
                ) : null}
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-[var(--radius)] border border-alert/25 bg-alert-wash p-3.5">
                  <p className="t-label font-semibold text-alert">What the adversary achieved</p>
                  <p className="t-small mt-1 text-ink">
                    {s.achieved}
                    {s.achievedCite ? <Cite ids={s.achievedCite} /> : null}
                  </p>
                </div>
                <div className="rounded-[var(--radius)] border border-seal/25 bg-seal-wash p-3.5">
                  <p className="t-label font-semibold text-seal">What stops it here</p>
                  <p className="t-small mt-1 text-ink">
                    {s.stops}
                    {s.stopsCite ? <Cite ids={s.stopsCite} /> : null}
                  </p>
                </div>
              </div>
              <TechDetail summary="Detection signal">
                <p>{s.detection}</p>
              </TechDetail>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
