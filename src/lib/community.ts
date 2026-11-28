/**
 * "Learn from the community": the people, newsletters, tools and write-ups in the Microsoft
 * identity, security and AI space that this site credits. /about lists them all, grouped; each
 * topic hub (and the Ignite 2026 hub) offers a few that match its topic.
 *
 * The list is the verified `community_sources` of the community research (November 28, 2026):
 * names, links and authors exactly as that research recorded them, with two exceptions. Where it
 * could not confirm someone's current MVP status, the MVP claim is left out; where it could not
 * identify an author, none is shown. The one-line descriptions follow what each source covers.
 * Before adding someone, check the source yourself, and check the MVP directory before writing
 * "MVP".
 *
 * Links are plain, followed links that open here: no nofollow, no noreferrer.
 */
import type { TopicId } from "./topics.ts";

export type CommunityGroup = "news" | "tools" | "identity" | "agents" | "secops" | "data" | "devices" | "ignite";

/** The groups on /about, in order. */
export const COMMUNITY_GROUPS: readonly { id: CommunityGroup; title: string }[] = [
  { id: "news", title: "Newsletters and podcasts" },
  { id: "tools", title: "Tools and references" },
  { id: "identity", title: "Identity and Microsoft Entra" },
  { id: "agents", title: "AI agents" },
  { id: "secops", title: "Security operations" },
  { id: "data", title: "Purview and data security" },
  { id: "devices", title: "Intune and devices" },
  { id: "ignite", title: "Ignite 2026" },
];

export interface CommunityResource {
  /** Exactly as the research recorded it. */
  name: string;
  /** Exactly as the research recorded it. */
  url: string;
  /** Who runs or wrote it, as the research recorded it; omitted when nobody could be identified. */
  author?: string;
  /** What it covers, in one line. */
  description: string;
  group: CommunityGroup;
  /** The topic hubs that offer it, the closest match first; none: listed on /about only. */
  topics: readonly TopicId[];
}

export const COMMUNITY: readonly CommunityResource[] = [
  /* ---------------------------- Newsletters and podcasts ---------------------------- */
  {
    name: "Entra.News (weekly newsletter) and Entra.Chat (podcast)",
    url: "https://entra.news/",
    author: "Merill Fernando and Joshua Fernando",
    description:
      "A weekly Microsoft Entra roundup: what Microsoft shipped (GA, preview, Message Center) and dozens of community posts, each credited by name.",
    group: "news",
    topics: ["identity"],
  },
  {
    name: "Entra.Chat podcast",
    url: "https://entra.chat",
    author: "Merill Fernando",
    description:
      "A weekly Entra podcast with Microsoft PMs, MVPs, researchers and practitioners; episode pages carry chapters and Microsoft Learn references.",
    group: "news",
    topics: [],
  },
  {
    name: "Admin.News newsletter family",
    url: "https://admin.news",
    author: "Merill Fernando with product editors",
    description:
      "Weekly newsletters for Microsoft admin and security work: Entra, Intune, Defender, Active Directory, Purview and Microsoft AI.",
    group: "news",
    topics: [],
  },
  {
    name: "Defender Weekly (Defender News)",
    url: "https://defender.admin.news",
    author: "Fabian Bader, editor",
    description:
      "Defender XDR, Endpoint, Office 365, Identity, Cloud Apps and Defender for Cloud, with Sentinel, Exposure Management and Security Copilot.",
    group: "news",
    topics: [],
  },
  {
    name: "Intune News",
    url: "https://intune.admin.news",
    author: "Andrew Taylor, editor",
    description: "A weekly Microsoft Intune digest.",
    group: "news",
    topics: [],
  },
  {
    name: "Purview News",
    url: "https://purview.admin.news",
    author: "Ewelina Paczkowska, editor",
    description: "A weekly Microsoft Purview digest: data loss prevention, eDiscovery and information protection.",
    group: "news",
    topics: ["governance"],
  },
  {
    name: "MSAI Weekly",
    url: "https://msai.ms",
    author: "Merill Fernando and Joanne Hayek",
    description:
      "A weekly Microsoft AI roundup: Microsoft 365 Copilot, GitHub Copilot, Foundry, Copilot Studio, Security Copilot and Agent 365, with MVP picks.",
    group: "news",
    topics: ["agents"],
  },
  {
    name: "Daily.Entra.News",
    url: "https://daily.entra.news",
    author: "Merill Fernando",
    description:
      "AI-generated daily tracking of changes to the Microsoft Learn docs and Message Center for Entra, a page per change, with RSS.",
    group: "news",
    topics: [],
  },
  {
    name: "Microsoft Cloud IT Pro Podcast - Non-Human Identities in Entra",
    url: "https://www.msclouditpropodcast.com/episode423/",
    author: "Hosts with guests Eric Woodruff and Chris Brumm",
    description: "An episode on non-human and agent identities in Microsoft Entra.",
    group: "news",
    topics: ["agents", "identity"],
  },

  /* ------------------------------ Tools and references ------------------------------ */
  {
    name: "merill.net (tools hub)",
    url: "https://merill.net/",
    author: "Merill Fernando (ex-Microsoft Entra Principal PM)",
    description:
      "Home of Maester, Graph X-Ray, Graph Permissions Explorer, cmd.ms, Lokka MCP, idPowerToys and the Zero Trust Assessment.",
    group: "tools",
    topics: [],
  },
  {
    name: "Graph Permissions Explorer",
    url: "https://graphpermissions.merill.net",
    author: "Merill Fernando",
    description: "Shows what data each Microsoft Graph permission unlocks.",
    group: "tools",
    topics: ["identity"],
  },
  {
    name: "Maester",
    url: "https://maester.dev",
    author: "Merill Fernando and Maester contributors",
    description:
      "Open-source security testing for Microsoft 365, with checks from CIS, CISA, the Zero Trust Assessment and EIDSCA.",
    group: "tools",
    topics: ["governance", "identity"],
  },
  {
    name: "awesome-entra",
    url: "https://github.com/merill/awesome-entra/blob/main/README.md",
    author: "Merill Fernando",
    description: "A curated list of Entra tools, blogs, YouTube channels and people to follow.",
    group: "tools",
    topics: [],
  },
  {
    name: "M365 Message Center and Roadmap Archive",
    url: "https://mc.merill.net",
    author: "Merill Fernando",
    description: "A public page for every Message Center, Roadmap and Azure Updates post, by its ID.",
    group: "tools",
    topics: [],
  },

  /* -------------------------- Identity and Microsoft Entra -------------------------- */
  {
    name: "Thomas Naunheim",
    url: "https://www.cloud-architekt.net/",
    author: "Thomas Naunheim (Microsoft MVP Security since 2020)",
    description:
      "Entra security, workload identities, EntraOps, AzureAD Attack and Defense, KQL hunting, and an Ignite 2026 identity recap with release-status labels.",
    group: "identity",
    topics: ["identity", "governance"],
  },
  {
    name: "Jan Bakker",
    url: "https://janbakker.tech/",
    author: "Jan Bakker (Microsoft MVP Security)",
    description:
      "Entra ID, Conditional Access, ID Governance, Global Secure Access, passkeys, agent identity blueprints and a resource catalog on agents.",
    group: "identity",
    topics: ["identity", "agents"],
  },
  {
    name: "Dirk-jan Mollema",
    url: "https://dirkjanm.io/",
    author: "Dirk-jan Mollema",
    description:
      "Offensive Entra ID research: actor tokens, Conditional Access bypasses, federated credential persistence and Windows Hello keys.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Eric on Identity",
    url: "https://ericonidentity.com/about/",
    author: "Eric Woodruff (Microsoft MVP Security, Semperis)",
    description: "Identity security research on Entra and Active Directory (UnOAuthorized, Silver SAML) and non-human identities.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Daniel Chronlund",
    url: "https://danielchronlund.com/post/zero-trust-for-ai-agents-when-machines-become-identities",
    // The research could not confirm his current MVP status, so none is claimed here.
    author: "Daniel Chronlund",
    description:
      "Zero Trust for AI agents, a Conditional Access design baseline, Agent 365, Conditional Access policy plans and DCToolbox.",
    group: "identity",
    topics: ["agents", "identity"],
  },
  {
    name: "Our Cloud Network",
    url: "https://ourcloudnetwork.com/authors/daniel-bradley/",
    author: "Daniel Bradley (Microsoft MVP Security)",
    description:
      "Quick write-ups of new Entra features (resource policies, PIM for app roles, unified roles) and Graph PowerShell.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Vasil Michev",
    url: "https://michev.info/",
    author: "Vasil Michev (Microsoft MVP, M365 and Security)",
    description: "Entra resource policies, tenant governance, the Graph API, Copilot cost management APIs and PowerShell.",
    group: "identity",
    topics: ["governance", "identity"],
  },
  {
    name: "Office 365 for IT Pros",
    url: "https://office365itpros.com/",
    author: "Tony Redmond (Microsoft MVP since 2004)",
    description: "Copilot retention and DLP, Purview, Entra ID changes with their Message Center IDs, and Microsoft 365 E7.",
    group: "identity",
    topics: ["governance"],
  },
  {
    name: "Practical365",
    url: "https://practical365.com/",
    author: "Tony Redmond and contributors",
    description: "Entra ID and Microsoft 365 security how-tos: app permission audits, break-glass accounts and Entra agents.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Nathan McNulty",
    url: "https://nathanmcnulty.com/",
    author: "Nathan McNulty (Microsoft MVP Security)",
    description:
      "Entra, Defender and Intune: passkeys, device code flow auditing and restricted management administrative units.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "DSInternals",
    url: "https://www.dsinternals.com/en/",
    author: "Michael Grafnetter (Microsoft MVP, SpecterOps)",
    description: "Active Directory and Entra security internals, Pass-the-Passkey research and Shadow Credentials.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Sam's Corner",
    url: "https://samilamppu.com/",
    author: "Sami Lamppu (Microsoft MVP)",
    description: "An Entra ID attack and defense playbook, Security Copilot agents and cloud security operations.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Michael Morten Sonne",
    url: "https://blog.sonnes.cloud/entra-id-pim-for-app-roles/",
    author: "Michael Morten Sonne",
    description: "Entra PIM for app roles, and Global Secure Access device access and client diagnostics.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Richard M. Hicks",
    url: "https://directaccess.richardhicks.com/2026/11/18/whats-new-in-entra-global-secure-access-client-for-windows-v2-35-136/",
    author: "Richard M. Hicks",
    description: "Global Secure Access client releases, Entra application proxy and PKI.",
    group: "identity",
    topics: ["identity"],
  },
  {
    name: "Datadog Security Labs",
    url: "https://securitylabs.datadoghq.com/articles/entra-access-packages-part-1-privileges/",
    author: "Katie Knowles",
    description: "Research into the privileges behind Entra access packages.",
    group: "identity",
    topics: ["identity", "governance"],
  },

  /* ------------------------------------ AI agents ----------------------------------- */
  {
    name: "Jannik Reinhard",
    url: "https://jannikreinhard.com/",
    author: "Jannik Reinhard (Microsoft MVP, AI Platform and Security)",
    description:
      "Foundry agents and how to secure them (network, identity, guardrails), Intune AI agent runtime protection, CLI vs MCP, and an Ignite 2026 AI and Intune recap.",
    group: "agents",
    topics: ["agents"],
  },
  {
    name: "Zero-Trust Agent Architecture (Tech Community)",
    url: "https://techcommunity.microsoft.com/blog/educatordeveloperblog/zero-trust-agent-architecture-how-to-actually-secure-your-agents/4473995",
    author: "Hazem Ali (Microsoft AI MVP)",
    description: "Securing agent tools, handling prompt injection, Prompt Shields on Foundry and an AI gateway.",
    group: "agents",
    topics: ["agents"],
  },
  {
    name: "Derk van der Woude",
    url: "https://derkvanderwoude.medium.com/",
    author: "Derk van der Woude (Microsoft Security MVP)",
    description:
      "Copilot Studio agent security, agent identity, the effects of Agent 365 license enforcement and the Defender AI agent inventory.",
    group: "agents",
    topics: ["agents", "identity"],
  },
  {
    name: "Tiago S. Carvalho - AI Agent Governance",
    url: "https://www.tiagoscarvalho.com/microsoft-365-copilot/ai-agent-governance-agent-365-entra-2026",
    author: "Tiago S. Carvalho",
    description:
      "Field notes on Agent 365 as the control plane over Entra Agent ID, and the limits of Conditional Access for agent behaviour.",
    group: "agents",
    topics: ["agents", "governance"],
  },
  {
    name: "Zenity Labs - A Copilot Studio Story",
    url: "https://labs.zenity.io/post/a-copilot-studio-story-2-when-aijacking-leads-to-full-data-exfiltration-bc4a",
    author: "Zenity Labs (vendor research)",
    description: "Research on Copilot Studio prompt injection and data exfiltration, disclosed to MSRC.",
    group: "agents",
    topics: ["agents"],
  },

  /* ------------------------------ Security operations ------------------------------- */
  {
    name: "Cloudbrothers",
    url: "https://cloudbrothers.info/en/",
    author: "Fabian Bader (Microsoft MVP)",
    description:
      "Defender XDR, Sentinel, KQL detections for Graph and AAD Graph activity logs, Conditional Access bypasses and EDR silencers.",
    group: "secops",
    topics: [],
  },
  {
    name: "Jeffrey Appel - Microsoft Security blog",
    url: "https://jeffreyappel.nl/",
    author: "Jeffrey Appel",
    description:
      "Defender for Endpoint and Defender suite series, custom data collection, the Sentinel data lake and attack chains across Defender.",
    group: "secops",
    topics: [],
  },
  {
    name: "KQL Query",
    url: "https://kqlquery.com/",
    author: "Bert-Jan Pals (Microsoft MVP, SIEM and XDR)",
    description: "KQL detection engineering, threat hunting, Defender XDR tables and a yearly roundup of community KQL sources.",
    group: "secops",
    topics: [],
  },
  {
    name: "FalconForce MDE Internals",
    url: "https://falconforce.nl/microsoft-defender-for-endpoint-internal-0x06-custom-collection/",
    // His MVP status is self-described (Medium profile), not confirmed in the MVP directory: none is claimed.
    author: "Olaf Hartong",
    description: "Defender for Endpoint telemetry internals, custom collection and detection engineering.",
    group: "secops",
    topics: [],
  },
  {
    name: "Rod's Blog (Security Copilot)",
    url: "https://rodtrent.substack.com/t/security-copilot",
    author: "Rod Trent",
    description: "Security Copilot prompts and promptbooks, Sentinel, and the newsletter THE PROMPT for Microsoft Security.",
    group: "secops",
    topics: [],
  },
  {
    name: "Microsoft Sentinel 101",
    url: "https://learnsentinel.blog/",
    author: "Matt Zorich",
    description: "KQL for Sentinel and Entra auditing. An archive: its newest posts date from 2022.",
    group: "secops",
    topics: [],
  },

  /* ---------------------------- Purview and data security --------------------------- */
  {
    name: "Welka's World",
    url: "https://www.welkasworld.com/about",
    author: "Ewelina Paczkowska (Microsoft MVP Security, Purview)",
    description: "Purview Exact Data Match, DLP, Insider Risk and Adaptive Protection, and Purview roles.",
    group: "data",
    topics: ["governance"],
  },
  {
    name: "Nikki Chapple",
    url: "https://nikkichapple.com/",
    author: "Nikki Chapple (Microsoft MVP, M365 and Security)",
    description:
      "Purview DLP for Copilot and generative AI, shadow AI governance, container sensitivity labels and oversharing.",
    group: "data",
    topics: ["governance", "agents"],
  },
  {
    name: "Albert Hoitingh - Things to Know About Microsoft Purview",
    url: "https://alberthoitingh.com/2026/11/09/things-to-know-about-microsoft-purview-november-2026/",
    author: "Albert Hoitingh",
    description: "A monthly roundup of Purview changes, built from Microsoft Learn and the Microsoft Security and Purview blogs.",
    group: "data",
    topics: ["governance"],
  },
  {
    name: "The Purview Practitioner",
    url: "https://www.thepurviewpractitioner.com/news",
    // The research could not identify who runs it.
    description: "Purview roadmap news, collected automatically and sorted by solution area.",
    group: "data",
    topics: [],
  },

  /* ------------------------------- Intune and devices ------------------------------- */
  {
    name: "Andrew Taylor",
    url: "https://andrewstaylor.com/",
    author: "Andrew Taylor (Microsoft MVP, Security for Intune)",
    description: "Intune, Autopilot, Security Copilot in Intune, the Intune Cookbook and EUC Toolbox.",
    group: "devices",
    topics: [],
  },
  {
    name: "Call4Cloud",
    url: "https://call4cloud.nl/about/",
    author: "Rudy Ooms (Microsoft MVP)",
    description: "Intune, Autopilot and Endpoint Privilege Management internals.",
    group: "devices",
    topics: [],
  },
  {
    name: "All about Microsoft Intune",
    url: "https://petervanderwoude.nl/",
    author: "Peter van der Woude (Microsoft MVP Security since 2015)",
    description: "Intune configuration with the matching Graph API details, and Windows management.",
    group: "devices",
    topics: [],
  },

  /* ----------------------------------- Ignite 2026 ---------------------------------- */
  {
    name: "conditionalaccess.tech",
    url: "https://conditionalaccess.tech/articles/Ignite/2026/microsofts-focus-is-clear-ai-agents-e7.html",
    // The page does not name its author.
    description: "An Ignite 2026 recap: AI agents, the agent identity model and Microsoft 365 E7.",
    group: "ignite",
    topics: [],
  },
  {
    name: "John Savill's Technical Training - Ignite 2026 Summary",
    url: "https://www.youtube.com/watch?v=S2owJynGRSI",
    author: "John Savill",
    description: "A video summary of the Ignite 2026 announcements.",
    group: "ignite",
    topics: [],
  },
  {
    name: "Ignite 2026 Book of News Explorer",
    url: "https://robquickenden.blog/wp-content/uploads/2026/11/Interactive_Ignite2026_Annoucements.html",
    author: "Rob Quickenden",
    description: "An interactive explorer of the Ignite 2026 announcements, by area.",
    group: "ignite",
    topics: [],
  },
];

/** At most this many on a hub; /about lists everything. */
export const HUB_COMMUNITY_LIMIT = 5;

/**
 * "From the community" on a topic hub: the resources offered on the topic, closest matches first
 * (those that list the topic first), then in list order, with at most one newsletter or podcast so
 * the block leads to write-ups and tools. At most `limit`.
 */
export function communityFor(topicId: TopicId, limit: number = HUB_COMMUNITY_LIMIT): CommunityResource[] {
  const matches = COMMUNITY.map((resource, index) => ({ resource, index, rank: resource.topics.indexOf(topicId) }))
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.index - b.index);
  const picked: CommunityResource[] = [];
  let news = 0;
  for (const { resource } of matches) {
    if (resource.group === "news") {
      if (news > 0) continue;
      news += 1;
    }
    picked.push(resource);
    if (picked.length === limit) break;
  }
  return picked;
}

/** The resources of one group, in list order. */
export function communityIn(group: CommunityGroup): CommunityResource[] {
  return COMMUNITY.filter((resource) => resource.group === group);
}

/** example.com, as the link reads. */
export function communityHost(url: string): string {
  return new URL(url).host.replace(/^www\./u, "");
}
