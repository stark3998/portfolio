import { Cite } from "./FtdPrimitives";

interface Row {
  capability: string;
  now: number;
  fy27: number;
  note: string;
  cite?: string[];
}

interface DomainGroup {
  id: string;
  title: string;
  rows: Row[];
}

const groups: DomainGroup[] = [
  {
    id: "D1",
    title: "Exposure management",
    rows: [
      { capability: "Asset & identity discovery", now: 1, fy27: 2, note: "Registry exists but is self-declared" },
      { capability: "Control validation / AEV", now: 1, fy27: 3, note: "Continuous agentic pentest being stood up" },
    ],
  },
  {
    id: "D2",
    title: "Adversary management",
    rows: [
      { capability: "Threat intelligence & scenarios", now: 2, fy27: 3, note: "Strongest existing domain" },
      {
        capability: "Detection requirements pipeline",
        now: 0,
        fy27: 2,
        note: "No scenario-to-requirement conversion today",
      },
      {
        capability: "Deepfake / social-engineering SOPs",
        now: 0,
        fy27: 2,
        note: "The largest gap against the real threat",
        cite: ["deepfake"],
      },
    ],
  },
  {
    id: "D3",
    title: "Adversary disruption",
    rows: [
      { capability: "Deception", now: 0, fy27: 2, note: "Nothing placed", cite: ["deception"] },
      {
        capability: "Machine-identity revocation",
        now: 0,
        fy27: 3,
        note: "No authority, no target time, no rehearsal",
      },
      { capability: "Threat hunting", now: 1, fy27: 2, note: "Exists, not agent-aware" },
    ],
  },
  {
    id: "D4",
    title: "Posture & policy",
    rows: [
      { capability: "Cloud & AI posture management", now: 1, fy27: 2, note: "Partial; AI-SPM not in place" },
      {
        capability: "Runtime enforcement of agent scope",
        now: 0,
        fy27: 2,
        note: "Registry is advisory only",
        cite: ["registry"],
      },
      { capability: "Segmentation", now: 1, fy27: 2, note: "Macro; microsegmentation is the journey" },
      { capability: "IT/OT governance", now: 0, fy27: 1, note: "A directly-described sector gap" },
    ],
  },
  {
    id: "F",
    title: "Foundation",
    rows: [
      { capability: "Programme governance", now: 2, fy27: 3, note: "Board committee already exists" },
      { capability: "Detection-engineering capacity", now: 1, fy27: 2, note: "Capacity not established" },
      {
        capability: "Forensic independence",
        now: 0,
        fy27: 2,
        note: "Hosted guardrails refuse defensive work",
        cite: ["refusal"],
      },
    ],
  },
];

/* Maturity Indicator Levels, MIL0 (not performed) to MIL3: a four-step
 * sequential scale, so one hue in rising strength rather than four colours. */
const milFill = [
  "bg-alert", // MIL0: not performed
  "bg-caution", // MIL1
  "bg-seal/70", // MIL2
  "bg-seal", // MIL3
];

function MilBadge({ level, target = false }: { level: number; target?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-3.5 w-1.5 rounded-[1px] ${
              i <= level ? (target ? "border border-ink-muted bg-transparent" : milFill[level]) : "bg-rule"
            }`}
          />
        ))}
      </span>
      <span className={`font-display text-xs tabular-nums ${target ? "text-ink-muted" : "font-semibold text-ink"}`}>
        MIL{level}
      </span>
    </span>
  );
}

export default function MaturityMatrix() {
  return (
    <div className="surface mt-6 p-5 sm:p-7">
      <h3 className="t-h3">Maturity by domain, assessed now and the FY27 target</h3>
      <p className="t-small mt-2 measure text-ink-muted">
        Maturity Indicator Levels run from MIL0 (not performed) to MIL3 (guided by policy, measured for effectiveness).
        Deliberately unflattering: a baseline that is not can only be revised downwards later.
      </p>

      <div className="mt-6 grid gap-7">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`mil-${g.id}`}>
            <h4 id={`mil-${g.id}`} className="t-h4 flex items-baseline gap-2 border-b border-rule-strong/60 pb-2">
              <span className="font-semibold tabular-nums text-seal">{g.id}</span>
              {g.title}
            </h4>
            <ul className="mt-1">
              {g.rows.map((r) => (
                <li
                  key={r.capability}
                  className="grid grid-cols-1 gap-1.5 border-b border-rule py-3 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)] md:items-center md:gap-4"
                >
                  <p className="t-ui font-medium text-ink">
                    {r.capability}
                    {r.cite ? <Cite ids={r.cite} /> : null}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="sr-only">Now:</span>
                    <MilBadge level={r.now} />
                    <span className="t-meta" aria-hidden="true">
                      to
                    </span>
                    <span className="sr-only">FY27 target:</span>
                    <MilBadge level={r.fy27} target />
                  </p>
                  <p className="t-meta">{r.note}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="t-meta mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-rule pt-4">
        <span className="font-semibold text-ink">Now</span>
        {["MIL0", "MIL1", "MIL2", "MIL3"].map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className={`size-3 rounded-[2px] ${milFill[i]}`} aria-hidden="true" />
            {l}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[2px] border border-ink-muted" aria-hidden="true" />
          Outlined: FY27 target
        </span>
      </div>
    </div>
  );
}
