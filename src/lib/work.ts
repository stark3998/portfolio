/**
 * The work showcase: three apps Jatin built and runs on Azure Container Apps. The home page shows
 * them as cards; /work tells each one in full. Every sentence here is built from the owner's own
 * facts about the apps: no numbers, users or clients beyond them.
 *
 * Screenshots come in two kinds (WORK_SHOTS). The External ID lab's documentation homepage is a
 * 1440x900 desktop capture. RoadTrip Copilot and the Entra Permissions Analyzer open on a narrow
 * sign-in page, so they are shown on a phone: 390x844 captures of their public pages at 3x,
 * signed out, in a device frame drawn in CSS (src/components/WorkShot.tsx). Both are converted
 * to WebP by scripts/build-work-images.mjs and served from public/work/ at the kind's widths.
 */
import type { TopicId } from "./topics.ts";

export type WorkId = "roadtrip-copilot" | "entra-permissions-analyzer" | "external-id-lab";

export type WorkShotKind = "desktop" | "phone";

/** Pixel size of each kind of screenshot and the WebP widths public/work/ holds of it. */
export const WORK_SHOTS = {
  desktop: { width: 1440, height: 900, widths: [640, 960, 1440] },
  phone: { width: 1170, height: 2532, widths: [390, 780, 1170] },
} as const satisfies Record<WorkShotKind, { width: number; height: number; widths: readonly number[] }>;

export interface WorkItem {
  id: WorkId;
  name: string;
  /** The live app. */
  url: string;
  /** Public source code, when there is any. */
  source?: string;
  /** Shown as a chip next to the name. */
  status?: string;
  /** The app scales to zero when idle, so its first load is slow: the links say so. */
  coldStart?: boolean;
  tagline: string;
  highlights: readonly [string, string, string];
  stack: readonly string[];
  /** The fuller story on /work: paragraphs built from the tagline and highlights. */
  story: readonly string[];
  /** The screenshot: its kind (WORK_SHOTS) and what it shows. */
  shot: { kind: WorkShotKind; alt: string };
  /** Topic hubs this work belongs to (src/lib/topics.ts). */
  topics: readonly TopicId[];
}

export const WORK: readonly WorkItem[] = [
  {
    id: "roadtrip-copilot",
    name: "RoadTrip Copilot",
    url: "https://trips.jatinmadan.com",
    status: "Invite only",
    coldStart: true,
    tagline: "Your crew's copilot for the long road: one shared itinerary, watched by AI agents.",
    highlights: [
      "AI agent fleet watches mountain passes, chain laws, weather, flights and park alerts, then proposes itinerary changes for people to approve.",
      "One API, three clients: offline-ready React PWA with web push, native SwiftUI iPhone app with widgets and Live Activities, and a Telegram group bot.",
      "Keyless Azure design: Container Apps web, worker and scheduler on one managed identity with Cosmos DB, Web PubSub and Key Vault, shipped by Terraform and GitHub OIDC.",
    ],
    stack: ["FastAPI", "React PWA", "SwiftUI", "Azure Container Apps", "Cosmos DB", "Web PubSub", "Microsoft Foundry"],
    story: [
      "The whole crew plans on one shared itinerary. A fleet of AI agents watches mountain passes, chain laws, weather, flights and park alerts along the way, then proposes itinerary changes for the people on the trip to approve.",
      "One API serves three clients: an offline-ready React PWA with web push, a native SwiftUI iPhone app with widgets and Live Activities, and a Telegram group bot.",
      "On Azure it runs without keys. The web, worker and scheduler Container Apps share one managed identity to reach Cosmos DB, Web PubSub and Key Vault, and Terraform and GitHub OIDC ship it. It is invite-only.",
    ],
    shot: {
      kind: "phone",
      alt: "The RoadTrip Copilot sign-in screen on a phone: the app icon, the line “Your crew’s copilot for the long road”, three features (live route conditions, alerts before the passes, plan together) and a Continue with Google button.",
    },
    topics: ["agents"],
  },
  {
    id: "entra-permissions-analyzer",
    name: "Entra Permissions Analyzer",
    url: "https://access.jatinmadan.com",
    source: "https://github.com/stark3998/Entra-Privilege-Analyzer",
    tagline: "Make least privilege measurable across Microsoft Entra ID.",
    highlights: [
      "Turns real Entra audit and sign-in activity into least-privilege role recommendations, exportable as Terraform, Bicep or ARM.",
      "Layered drift detection: first-seen actions, z-score and burst anomalies, impossible travel, peer-group deviation and Entra ID Protection risk signals.",
      "Multi-tenant SaaS on Azure Container Apps with tenant-partitioned Cosmos DB, human-approved on-behalf-of remediation and AI executive narratives.",
    ],
    stack: [
      "FastAPI",
      "React",
      "Microsoft Graph",
      "Azure Container Apps",
      "Cosmos DB",
      "Redis",
      "Microsoft Foundry",
    ],
    story: [
      "It starts from what identities actually do: real Entra audit and sign-in activity becomes least-privilege role recommendations, which export as Terraform, Bicep or ARM.",
      "Drift detection works in layers: first-seen actions, z-score and burst anomalies, impossible travel, peer-group deviation and Entra ID Protection risk signals.",
      "It is a multi-tenant SaaS on Azure Container Apps, with tenant-partitioned Cosmos DB, on-behalf-of remediation that a person approves, and AI executive narratives. The source is on GitHub.",
    ],
    // The live page's "2027 SaaS security intelligence" badge, a copy slip in the app, is painted out of
    // this capture until the app drops it; recapture then (scripts/build-work-images.mjs).
    shot: {
      kind: "phone",
      alt: "The Entra Permissions Analyzer landing page on a phone: the headline “Make least privilege measurable.” above a Sign in with Microsoft card.",
    },
    topics: ["identity", "governance"],
  },
  {
    id: "external-id-lab",
    name: "Entra External ID Native Auth Lab",
    url: "https://externalid.jatinmadan.com",
    source: "https://github.com/stark3998/Entra-ExternalID-ReactJS-Sample",
    tagline: "A hands-on lab for Microsoft Entra External ID: Native Auth, MSAL popup and redirect, side by side.",
    highlights: [
      "Implements Entra External ID Native Auth end to end over raw HTTP: sign-in, sign-up, MFA, method registration and password reset.",
      "Documentation-first public homepage: API reference, flow walkthroughs, a popup-vs-redirect decision matrix and a Postman collection.",
      "Built for live demos: switchable themes, Developer and End User modes, token inspection and operator diagnostics.",
    ],
    stack: ["Node.js/Express", "MSAL Browser", "Native Auth APIs", "Microsoft Graph", "Azure Container Apps"],
    story: [
      "It implements Entra External ID Native Auth end to end over raw HTTP (sign-in, sign-up, MFA, method registration and password reset) and sets it beside MSAL popup and redirect, so each flow can be compared with the others.",
      "The public homepage is documentation first: an API reference, flow walkthroughs, a popup-vs-redirect decision matrix and a Postman collection.",
      "It is built for live demos, with switchable themes, Developer and End User modes, token inspection and operator diagnostics. It is published as CodexJay External ID, and the source is on GitHub.",
    ],
    shot: {
      kind: "desktop",
      alt: "The Entra External ID lab homepage, published as CodexJay External ID: “Native Authentication for External Identities” on a blue banner, with Try it live and Explore the API buttons and a Developer Mode and End User Mode switch.",
    },
    topics: ["identity"],
  },
];

/** A public repository /work lists, with a line on what it is. */
export interface OpenSourceRepo {
  /** The repository's name on GitHub (github.com/stark3998/<name>). */
  name: string;
  /** What it is, in one line: shown instead of GitHub's description, which several lack. */
  blurb: string;
}

/**
 * The open-source repositories /work lists, in this order. An allowlist: a new public repository
 * shows only once someone decides it belongs here. Left out on purpose: anything built for or
 * exported from the day job, personal trackers, scrapers, and this site's own repository (its
 * history still holds material that was taken down).
 */
export const OPEN_SOURCE: readonly OpenSourceRepo[] = [
  {
    name: "Security-Agents-MS",
    blurb:
      "A multi-agent SecOps fleet on Azure AI Foundry Agent Service: an orchestrator hands investigations to specialist agents over Microsoft Graph, Sentinel and Defender XDR, and every fix waits for a person to approve it.",
  },
  {
    name: "Entra-Security-Analytics",
    blurb:
      "A self-hosted SIEM for Microsoft 365: collectors across Entra ID, Exchange, SharePoint, Defender and Purview, correlation rules mapped to MITRE, user risk scoring and AI-assisted investigation.",
  },
  {
    name: "Agents-Log-Monitor",
    blurb:
      "Monitoring and governance for AI agents: it checks what coding agents and Foundry and Copilot Studio agents do against what each is meant to do, then alerts, asks a person or blocks.",
  },
  {
    name: "Personal-Outlook-Agent",
    blurb:
      "Local-first automation for desktop Outlook on macOS and Windows, exposed as an MCP server, a REST API and a CLI, with every change confirmed before it runs.",
  },
  {
    name: "Blog-Writer",
    blurb: "The AI writing pipeline behind this site's articles: research, drafting, automated source checks and publishing.",
  },
  {
    name: "enhancedRC4",
    blurb: "A stronger RC4: a new pseudo-random bit generator that addresses weaknesses in the cipher's original key stream.",
  },
  {
    name: "SwiftNet",
    blurb: "SwiftNet, an adaptive communication system for IoT devices.",
  },
  {
    name: "VisionOS",
    blurb: "visionOS projects that bring a learning management system into virtual reality.",
  },
];

export function workItem(id: WorkId): WorkItem {
  const item = WORK.find((work) => work.id === id);
  if (!item) throw new Error(`Unknown work ${id}`);
  return item;
}

/** The address without the scheme, as people read it: trips.jatinmadan.com. */
export function displayHost(url: string): string {
  return new URL(url).host;
}

/** What the links to a sleeping app say about its first load. */
export const COLD_START_NOTE = "The app sleeps when idle, so the first load can take about 30 seconds.";

/** srcset for a work screenshot: every width of its kind that exists in public/work/. */
export function workSrcSet(item: Pick<WorkItem, "id" | "shot">): string {
  return WORK_SHOTS[item.shot.kind].widths.map((width) => `/work/${item.id}-${width}.webp ${width}w`).join(", ");
}

/** The screenshot's fallback src: its middle width (960 for a desktop shot, 780 for a phone). */
export function workSrc(item: Pick<WorkItem, "id" | "shot">): string {
  return `/work/${item.id}-${WORK_SHOTS[item.shot.kind].widths[1]}.webp`;
}
