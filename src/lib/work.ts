/**
 * The work showcase: three apps Jatin built and runs on Azure Container Apps. The home page shows
 * them as cards; /work tells each one in full. Every sentence here is built from the owner's own
 * facts about the apps: no numbers, users or clients beyond them.
 *
 * Screenshots are 1440x900 captures converted to WebP by scripts/build-work-images.mjs, served
 * from public/work/ at the widths in WORK_IMAGE_WIDTHS.
 */
import type { TopicId } from "./topics.ts";

export type WorkId = "roadtrip-copilot" | "entra-permissions-analyzer" | "external-id-lab";

export interface WorkItem {
  id: WorkId;
  name: string;
  /** The live app. */
  url: string;
  /** Public source code, when there is any. */
  source?: string;
  /** Shown as a chip next to the name. */
  status?: string;
  tagline: string;
  highlights: readonly [string, string, string];
  stack: readonly string[];
  /** The fuller story on /work: paragraphs built from the tagline and highlights. */
  story: readonly string[];
  image: { alt: string };
  /** Topic hubs this work belongs to (src/lib/topics.ts). */
  topics: readonly TopicId[];
}

export const WORK_IMAGE_WIDTHS = [640, 960, 1440] as const;
export const WORK_IMAGE_SIZE = { width: 1440, height: 900 } as const;

export const WORK: readonly WorkItem[] = [
  {
    id: "roadtrip-copilot",
    name: "RoadTrip Copilot",
    url: "https://trips.jatinmadan.com",
    status: "Private beta",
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
      "On Azure it runs without keys. The web, worker and scheduler Container Apps share one managed identity to reach Cosmos DB, Web PubSub and Key Vault, and Terraform and GitHub OIDC ship it. It is in private beta, by invitation.",
    ],
    image: {
      alt: "The RoadTrip Copilot sign-in screen: the app icon, the line “Your crew’s copilot for the long road”, three features (live route conditions, alerts before the passes, plan together) and a Continue with Google button.",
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
    image: {
      alt: "The Entra Permissions Analyzer landing page: the headline “Make least privilege measurable.” beside a Sign in with Microsoft card.",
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
      "Built for client demos: switchable themes, Developer and End User modes, token inspection and operator diagnostics.",
    ],
    stack: ["Node.js/Express", "MSAL Browser", "Native Auth APIs", "Microsoft Graph", "Azure Container Apps"],
    story: [
      "It implements Entra External ID Native Auth end to end over raw HTTP (sign-in, sign-up, MFA, method registration and password reset) and sets it beside MSAL popup and redirect, so each flow can be compared with the others.",
      "The public homepage is documentation first: an API reference, flow walkthroughs, a popup-vs-redirect decision matrix and a Postman collection.",
      "It is built for client demos, with switchable themes, Developer and End User modes, token inspection and operator diagnostics. The source is on GitHub.",
    ],
    image: {
      alt: "The Entra External ID lab homepage: “Native Authentication for External Identities” on a blue banner, with Try it live and Explore the API buttons and a Developer Mode and End User Mode switch.",
    },
    topics: ["identity"],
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

/** srcset for a work screenshot: every width that exists in public/work/. */
export function workSrcSet(id: WorkId): string {
  return WORK_IMAGE_WIDTHS.map((width) => `/work/${id}-${width}.webp ${width}w`).join(", ");
}

export function workSrc(id: WorkId, width: (typeof WORK_IMAGE_WIDTHS)[number] = 960): string {
  return `/work/${id}-${width}.webp`;
}
