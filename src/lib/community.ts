/**
 * "Learn from the community": people and projects worth following in the Microsoft identity,
 * security and AI space, credited on /about and on the topic hubs. A short, curated list, meant to
 * grow. Every entry was checked against its own site (name, owner and what it says it is) when it
 * was added; descriptions follow the site's own words.
 *
 * Links are plain, followed links: no nofollow, same tab.
 */
import type { TopicId } from "./topics.ts";

export interface CommunityResource {
  name: string;
  url: string;
  /** Who runs it. */
  by: string;
  /** What it is, in one line. */
  description: string;
  topics: readonly TopicId[];
}

export const COMMUNITY: readonly CommunityResource[] = [
  {
    name: "merill.net",
    url: "https://merill.net/",
    by: "Merill Fernando",
    description: "Practical notes on Microsoft Entra, AI, security and Graph, and a shelf of free community tools.",
    topics: ["identity", "agents"],
  },
  {
    name: "Entra.News",
    url: "https://entra.news/",
    by: "Merill Fernando",
    description: "A weekly newsletter for Microsoft admins and security folks on the latest in Microsoft Entra.",
    topics: ["identity"],
  },
  {
    name: "Entra.Chat",
    url: "https://entra.chat/",
    by: "Merill Fernando",
    description: "A weekly podcast on Microsoft Entra: the latest news, features and best practices.",
    topics: ["identity"],
  },
  {
    name: "Maester",
    url: "https://maester.dev/",
    by: "Open source",
    description:
      "Security testing for Microsoft 365, Entra, Azure and Active Directory, with checks across CIS, CISA SCuBA, EIDSCA and ORCA.",
    topics: ["identity", "governance"],
  },
  {
    name: "Cloud-Architekt",
    url: "https://www.cloud-architekt.net/",
    by: "Thomas Naunheim",
    description:
      "Research and real-world experience on identity and security in Microsoft Azure, from workload identities to privileged access.",
    topics: ["identity", "governance"],
  },
  {
    name: "JanBakker.tech",
    url: "https://janbakker.tech/",
    by: "Jan Bakker",
    description: "Practical guides on Microsoft Entra, identity and security.",
    topics: ["identity"],
  },
  {
    name: "Admin.News",
    url: "https://admin.news/",
    by: "Merill Fernando",
    description:
      "Weekly and daily newsletters for Microsoft admins, covering Entra, Intune, Defender, Active Directory, Purview and Microsoft AI.",
    topics: ["governance"],
  },
  {
    name: "Azure Charts",
    url: "https://azurecharts.com/",
    by: "Alexey Polkovnikov",
    description: "A clarity-focused way to explore the Azure cloud, live.",
    topics: ["governance"],
  },
  {
    name: "PnP: Copilot, Microsoft 365 and Power Platform Community",
    url: "https://pnp.github.io/",
    by: "Community",
    description: "Samples, guidance, SDKs, tools and community calls for building with Copilot, Microsoft 365 and Power Platform.",
    topics: ["agents"],
  },
  {
    name: "John Savill's Technical Training",
    url: "https://www.youtube.com/@NTFAQGuy",
    by: "John Savill",
    description: "Videos made to help you learn, with a big focus on Azure, AI, DevOps and PowerShell.",
    topics: ["agents", "governance"],
  },
];

export function communityFor(topicId: TopicId): CommunityResource[] {
  return COMMUNITY.filter((resource) => resource.topics.includes(topicId));
}

/** example.com, as the link reads. */
export function communityHost(url: string): string {
  return new URL(url).host.replace(/^www\./u, "");
}
