/**
 * The Microsoft Ignite 2026 announcement tracker on /ignite-2026: one row per announcement, with
 * its product, the feature, its status (GA or preview), the day it was announced, Microsoft's own
 * sources and, where there is one, the post on this site that covers it. Each row has an anchor
 * (/ignite-2026#<anchor>) that others can link to.
 *
 * A row is added only once a fetched Microsoft page confirms both its status at Ignite and the day
 * it was announced; announcements that Microsoft's own pages disagree on, or that shipped before
 * Ignite, are left out. While the list is empty the page lists the posts only. A row's lastVerified
 * is the day its status was last checked against those pages. When adding, changing or re-checking
 * rows, set IGNITE_2026_UPDATED to the day of the change: it dates the hub (igniteHubUpdated: the
 * hub's "Updated" and dateModified, the home page's "Now tracking" and the sitemap).
 *
 * Pure data and functions, unit tested in test/ignite2026.test.ts. Runs in Node directly too, so
 * imports carry explicit extensions.
 */
import type { BlogPostMeta } from "./blog-types.ts";
import { isIgnite2026 } from "./topics.ts";

export const ANNOUNCEMENT_STATUSES = ["GA", "Preview"] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export interface OfficialSource {
  /** What the page is, as the table shows it: "Book of News", "Microsoft Learn: Agent ID". */
  title: string;
  /** https, on Microsoft's own sites. */
  url: string;
}

export interface IgniteAnnouncement {
  /** The product as Microsoft names it: "Microsoft Entra". */
  product: string;
  /** The feature or change: "Agent ID for local agents". */
  feature: string;
  status: AnnouncementStatus;
  /**
   * A short qualifier shown under the status, such as "From January 2027" for a preview
   * announced at Ignite that starts later. Plain text, at most 40 characters.
   */
  note?: string;
  /** The day it was announced, YYYY-MM-DD. */
  announced: string;
  /**
   * The day the status was last checked against Microsoft's own pages, YYYY-MM-DD, shown under the
   * status as "Checked <date>". Rows without it show no date.
   */
  lastVerified?: string;
  /** Microsoft's own sources (the Book of News, product blogs, Microsoft Learn): at least one. */
  sources: readonly OfficialSource[];
  /** The slug of the post on this site that covers it. */
  relatedPost?: string;
  /**
   * The row's anchor. By default it is made from the product and the feature; set it to keep old
   * links working when either is renamed.
   */
  anchor?: string;
}

/** The day the rows last changed (YYYY-MM-DD), or null while there are none. */
export const IGNITE_2026_UPDATED: string | null = "2026-11-30";

/** The announcements, in the order the table shows them. */
export const IGNITE_2026_ANNOUNCEMENTS: readonly IgniteAnnouncement[] = [
  {
    product: "Microsoft Entra",
    feature: "Conditional Access for assistive agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Agent 365 blog: What's new at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/agent-365-blog/whats-new-in-microsoft-agent-365-ignite-2026/4571753" },
    ],
    relatedPost: "agent-conditional-access-from-token-to-tool",
  },
  {
    product: "Microsoft Entra",
    feature: "Conditional Access support for Windows 365 for Agents",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Learn docs still say preview",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Secure agent users with Conditional Access", url: "https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-agent-user" },
    ],
    relatedPost: "agent-conditional-access-from-token-to-tool",
  },
  {
    product: "Microsoft Entra",
    feature: "Resource policy for Microsoft Graph write requests",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Entra resource policy", url: "https://learn.microsoft.com/en-us/entra/id-governance/tenant-governance/resource-policy-overview" },
    ],
    relatedPost: "test-entra-resource-policy-before-okta-migration",
  },
  {
    product: "Microsoft Entra",
    feature: "Tenant Governance cross-tenant configuration management",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Tenant Governance configuration management", url: "https://learn.microsoft.com/en-us/entra/id-governance/tenant-governance/configuration-management" },
    ],
    relatedPost: "test-entra-resource-policy-before-okta-migration",
  },
  {
    product: "Microsoft Entra",
    feature: "Automated lifecycle management of agent identities",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Learn docs still say preview",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Entra Agent ID lifecycle policies", url: "https://learn.microsoft.com/en-us/entra/id-governance/agent-lifecycle-policies" },
    ],
    relatedPost: "entra-agent-id-governance-before-migration-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "Dynamic permissions to remediate over-privileged agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: What is Dynamic permissions?", url: "https://learn.microsoft.com/en-us/entra/id-governance/dynamic-permissions-overview" },
    ],
    relatedPost: "entra-agent-id-governance-before-migration-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "Access packages for digital teammates",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Create an access package", url: "https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-create" },
    ],
    relatedPost: "entra-agent-id-governance-before-migration-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "PIM just-in-time Azure role activation for AI agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Activate Azure resource roles in PIM (agent API)", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-resource-roles-activate-your-roles?pivots=api" },
    ],
    relatedPost: "proving-access-ends-with-microsoft-entra-pim",
  },
  {
    product: "Microsoft Entra",
    feature: "PIM Azure role activation from the My Access portal",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Activate Azure resource roles in PIM (My Access)", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-resource-roles-activate-your-roles?pivots=my-access" },
    ],
    relatedPost: "proving-access-ends-with-microsoft-entra-pim",
  },
  {
    product: "Microsoft Entra",
    feature: "PIM Azure VM access from My Access, with session recording",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Connect to an Azure VM from My Access", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-connect-virtual-machine-my-access" },
      { title: "Microsoft Learn: PIM audit report and session recordings", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/azure-pim-resource-rbac" },
    ],
    relatedPost: "proving-access-ends-with-microsoft-entra-pim",
  },
  {
    product: "Microsoft Entra",
    feature: "PIM for app roles, PIM-only mode and bulk management",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: PIM for app roles (preview)", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/concept-pim-for-app-roles" },
      { title: "Microsoft Learn: Configure PIM-only mode for Azure (preview)", url: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-how-to-enable-pim-only-mode" },
    ],
    relatedPost: "proving-access-ends-with-microsoft-entra-pim",
  },
  {
    product: "Microsoft Entra",
    feature: "High assurance credentials (identity-verified passkeys)",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Microsoft Entra high assurance", url: "https://learn.microsoft.com/en-us/entra/verified-id/high-assurance" },
    ],
    relatedPost: "entra-identity-verified-passkeys-before-okta-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "Conditional Access grant to require identity verification",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Require identity verification with Conditional Access", url: "https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-require-identity-verification" },
    ],
    relatedPost: "entra-identity-verified-passkeys-before-okta-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "Global Secure Access in Edge for Business",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Secure enterprise browser overview", url: "https://learn.microsoft.com/en-us/entra/global-secure-access/concept-secure-enterprise-browser" },
    ],
    relatedPost: "global-secure-access-edge-for-business-pilot",
  },
  {
    product: "Microsoft Entra",
    feature: "Backup and Recovery Premium with 30-day retention",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Entra Backup and Recovery plans", url: "https://learn.microsoft.com/en-us/entra/backup/backup-recovery-plans" },
    ],
    relatedPost: "entra-backup-premium-hard-deletion-protection-cutover",
  },
  {
    product: "Microsoft Entra",
    feature: "Guest lifecycle policies in ID Governance",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
      { title: "Microsoft Learn: Guest lifecycle policies", url: "https://learn.microsoft.com/en-us/entra/id-governance/guest-lifecycle-policies" },
    ],
    relatedPost: "piloting-entra-guest-lifecycle-policies-before-deletion",
  },
  {
    product: "Microsoft Agent 365",
    feature: "Dynamic agent risk assessment for each agent",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Agent 365 blog: What's new at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/agent-365-blog/whats-new-in-microsoft-agent-365-ignite-2026/4571753" },
      { title: "Microsoft Entra blog: AI is changing access", url: "https://techcommunity.microsoft.com/blog/microsoft-entra-blog/ai-is-changing-access-see-how-microsoft-entra-helps-you-stay-ahead-/4556456" },
    ],
  },
  {
    product: "Microsoft Defender for Endpoint",
    feature: "Runtime protection for local AI agents on Windows",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Learn docs still say preview",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Defender blog: What's new at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/microsoftthreatprotectionblog/ignite-2026-whats-new-in-microsoft-defender--sentinel/4569975" },
      { title: "Microsoft Agent 365 blog: What's new at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/agent-365-blog/whats-new-in-microsoft-agent-365-ignite-2026/4571753" },
      { title: "Microsoft Learn: AI agent runtime protection (preview)", url: "https://learn.microsoft.com/en-us/defender-endpoint/ai-agent-runtime-protection-overview" },
    ],
    relatedPost: "local-ai-agent-enforcement-with-defender-for-endpoint",
  },
  {
    product: "Microsoft Intune",
    feature: "Compliance policy for devices running unapproved agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Intune blog: What's new at Ignite", url: "https://techcommunity.microsoft.com/blog/microsoftintuneblog/what%E2%80%99s-new-in-microsoft-intune-at-microsoft-ignite/4570003" },
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
    ],
    relatedPost: "local-ai-agent-enforcement-with-defender-for-endpoint",
  },
  {
    product: "Microsoft Intune",
    feature: "Agent containment policy for MXC-enabled agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Intune blog: What's new at Ignite", url: "https://techcommunity.microsoft.com/blog/microsoftintuneblog/what%E2%80%99s-new-in-microsoft-intune-at-microsoft-ignite/4570003" },
      { title: "Intune Customer Success blog: Governing local AI agents with Intune", url: "https://techcommunity.microsoft.com/blog/intunecustomersuccess/a-guide-to-governing-local-ai-agents-with-intune/4573284" },
    ],
    relatedPost: "intune-mxc-defender-runtime-protection-before-go-live",
  },
  {
    product: "Windows",
    feature: "Process container improvements for Execution Containers",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Learn: What's new for Windows developers", url: "https://learn.microsoft.com/en-us/windows/apps/whats-new/whats-new-for-developers" },
    ],
    relatedPost: "intune-mxc-defender-runtime-protection-before-go-live",
  },
  {
    product: "Windows 365",
    feature: "On-premises app access for agent users on Cloud PCs",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Windows IT Pro blog: Windows 365 at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-365-at-ignite-2026-introducing-new-cloud-pc-capabilities-for-people-agen/4570006" },
      { title: "Microsoft Learn: What's new in Windows 365 for Agents", url: "https://learn.microsoft.com/en-us/windows-365/agents/whats-new" },
    ],
    relatedPost: "windows-365-for-agents-gating-on-premises-writes",
  },
  {
    product: "Microsoft Purview",
    feature: "DLP for Copilot grounding on unlabeled sensitive files",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "From January 2027",
    sources: [
      { title: "Microsoft Security blog: Secure the data that fuels AI", url: "https://techcommunity.microsoft.com/blog/microsoft-security-blog/secure-the-data-that-fuels-ai-with-microsoft-purview/4573266" },
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
    ],
    relatedPost: "purview-dlp-coverage-for-copilot-and-local-agents",
  },
  {
    product: "Microsoft Purview",
    feature: "DLP for files attached or linked in Copilot prompts",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "From January 2027",
    sources: [
      { title: "Microsoft Security blog: Secure the data that fuels AI", url: "https://techcommunity.microsoft.com/blog/microsoft-security-blog/secure-the-data-that-fuels-ai-with-microsoft-purview/4573266" },
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
    ],
    relatedPost: "purview-dlp-coverage-for-copilot-and-local-agents",
  },
  {
    product: "Microsoft Purview",
    feature: "DLP for local AI agents on Windows, scoped per agent",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "From January 2027",
    sources: [
      { title: "Microsoft Security blog: Secure the data that fuels AI", url: "https://techcommunity.microsoft.com/blog/microsoft-security-blog/secure-the-data-that-fuels-ai-with-microsoft-purview/4573266" },
      { title: "Microsoft Agent 365 blog: What's new at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/agent-365-blog/whats-new-in-microsoft-agent-365-ignite-2026/4571753" },
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
    ],
    relatedPost: "purview-dlp-coverage-for-copilot-and-local-agents",
  },
  {
    product: "Microsoft Purview",
    feature: "Agent activity signals in Agent 365 Unified Agent Risk score",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Security blog: Secure the data that fuels AI", url: "https://techcommunity.microsoft.com/blog/microsoft-security-blog/secure-the-data-that-fuels-ai-with-microsoft-purview/4573266" },
    ],
  },
  {
    product: "Microsoft Foundry",
    feature: "Network egress controls for hosted agents",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Transform rules remain in preview",
    sources: [
      { title: "Azure Updates: Network egress controls for hosted agents GA", url: "https://azure.microsoft.com/en-us/updates?id=571821" },
      { title: "Microsoft Foundry blog: Hosted agents at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/hosted-agents-foundry-agent-service-ignite-2026/" },
      { title: "Microsoft Learn: Add guardrails to a hosted agent", url: "https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/add-hosted-agent-guardrails" },
    ],
    relatedPost: "foundry-hosted-agent-egress-is-not-mcp-authorization",
  },
  {
    product: "Microsoft Foundry",
    feature: "Azure Policy governance for hosted agent egress",
    status: "Preview",
    announced: "2026-11-18",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Foundry blog: Hosted agents at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/hosted-agents-foundry-agent-service-ignite-2026/" },
      { title: "Microsoft Learn: Govern hosted agent egress with Azure Policy", url: "https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/govern-hosted-agent-egress-azure-policy" },
      { title: "Microsoft Foundry blog: What's new in Foundry Agent Service", url: "https://devblogs.microsoft.com/foundry/whats-new-in-foundry-agent-service-at-ignite-2026/" },
    ],
    relatedPost: "foundry-hosted-agent-egress-is-not-mcp-authorization",
  },
  {
    product: "Microsoft Foundry",
    feature: "Private certificate authority trust for agents",
    status: "Preview",
    announced: "2026-11-18",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Foundry blog: Hosted agents at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/hosted-agents-foundry-agent-service-ignite-2026/" },
      { title: "Microsoft Learn: Connect agents to services that use a private CA", url: "https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/private-certificate-authority" },
      { title: "Microsoft Foundry blog: What's new in Foundry Agent Service", url: "https://devblogs.microsoft.com/foundry/whats-new-in-foundry-agent-service-at-ignite-2026/" },
    ],
    relatedPost: "foundry-hosted-agent-egress-is-not-mcp-authorization",
  },
  {
    product: "Microsoft Foundry",
    feature: "Agent controls runtime policy service",
    status: "Preview",
    announced: "2026-11-18",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Command Line: Introducing agent controls", url: "https://commandline.microsoft.com/introducing-agent-controls-an-enterprise-control-plane-for-agent-behavior/" },
      { title: "Microsoft Learn: What are agent controls?", url: "https://learn.microsoft.com/en-us/azure/foundry/agent-controls/overview" },
      { title: "Microsoft Foundry blog: What's new at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/whats-new-in-microsoft-foundry-ignite-2026/" },
    ],
    relatedPost: "proving-enforcement-with-microsoft-foundry-agent-controls",
  },
  {
    product: "Microsoft Foundry",
    feature: "Open-weight models and hosted agents on your AKS clusters",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Limited preview by sign-up",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Apps on Azure blog: AKS at Microsoft Ignite 2026", url: "https://techcommunity.microsoft.com/blog/appsonazureblog/run-models-and-agents-on-your-own-kubernetes-clusters-aks-at-microsoft-ignite-20/4573912" },
      { title: "Microsoft Foundry blog: Hosted agents at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/hosted-agents-foundry-agent-service-ignite-2026/" },
    ],
    relatedPost: "testing-azure-agent-grid-and-aks-agent-sandbox",
  },
  {
    product: "Microsoft Foundry",
    feature: "Approved-tools Azure Policy and project tool controls",
    status: "Preview",
    announced: "2026-11-18",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Foundry blog: Tools and Toolboxes in Foundry", url: "https://devblogs.microsoft.com/foundry/build-once-reuse-across-your-agent-fleet-tools-and-toolboxes-in-foundry/" },
      { title: "Microsoft Learn: Govern tools in Microsoft Foundry", url: "https://learn.microsoft.com/en-us/azure/foundry/control-plane/govern-tools" },
    ],
    relatedPost: "foundry-toolbox-controls-for-production-write-access",
  },
  {
    product: "Microsoft Foundry",
    feature: "Insights for recurring issues in production traces",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Azure blog: Continuous improvement comes to Microsoft Foundry", url: "https://azure.microsoft.com/en-us/blog/continuous-improvement-comes-to-microsoft-foundry/" },
      { title: "Microsoft Learn: Find recurring issues with insights", url: "https://learn.microsoft.com/en-us/azure/foundry/observability/how-to/agent-insights" },
    ],
  },
  {
    product: "Microsoft Foundry",
    feature: "Multi-turn (conversation-level) evaluation",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    note: "Azure Updates lists it as preview",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Foundry blog: What's new at Ignite 2026", url: "https://devblogs.microsoft.com/foundry/whats-new-in-microsoft-foundry-ignite-2026/" },
      { title: "Microsoft Learn: Evaluate conversation datasets", url: "https://learn.microsoft.com/en-us/azure/foundry/observability/how-to/cloud-evaluation-conversations" },
    ],
  },
  {
    product: "Microsoft Foundry",
    feature: "Agent optimizer: insights handoff, skill, cost optimization",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Azure blog: Continuous improvement comes to Microsoft Foundry", url: "https://azure.microsoft.com/en-us/blog/continuous-improvement-comes-to-microsoft-foundry/" },
      { title: "Microsoft Learn: Fix insights with agent optimizer", url: "https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/optimize-agents-from-insights" },
      { title: "Microsoft Learn: Optimize skills", url: "https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/optimize-skills-from-traces" },
    ],
  },
  {
    product: "Microsoft Foundry",
    feature: "Human-in-the-loop evaluation and safety rubric evaluators",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Azure blog: Continuous improvement comes to Microsoft Foundry", url: "https://azure.microsoft.com/en-us/blog/continuous-improvement-comes-to-microsoft-foundry/" },
      { title: "Microsoft Learn: Human in the loop", url: "https://learn.microsoft.com/en-us/azure/foundry/observability/how-to/human-in-the-loop" },
      { title: "Microsoft Learn: Safety rubric evaluators", url: "https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators" },
    ],
  },
  {
    product: "Foundry IQ",
    feature: "Knowledge graphs (entity and topic graphs)",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Foundry blog: Foundry IQ knowledge graphs", url: "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/foundry-iq-introducing-knowledge-graphs-engineered-for-agents/4572683" },
      { title: "Microsoft Learn: Knowledge graph features overview", url: "https://learn.microsoft.com/en-us/azure/search/knowledge-graph-features-overview" },
    ],
    relatedPost: "foundry-iq-sharepoint-permissions-and-revocation",
  },
  {
    product: "Foundry IQ",
    feature: "Microsoft Retriever 1 retrieval model",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Foundry blog: Foundry IQ knowledge graphs", url: "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/foundry-iq-introducing-knowledge-graphs-engineered-for-agents/4572683" },
      { title: "Microsoft Learn: Use Microsoft Retriever 1", url: "https://learn.microsoft.com/en-us/azure/search/agentic-retrieval-how-to-use-microsoft-retriever" },
    ],
    relatedPost: "foundry-iq-sharepoint-permissions-and-revocation",
  },
  {
    product: "Foundry IQ",
    feature: "Indexed SharePoint knowledge source with permissions",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Foundry blog: Foundry IQ knowledge graphs", url: "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/foundry-iq-introducing-knowledge-graphs-engineered-for-agents/4572683" },
      { title: "Microsoft Learn: Create an indexed SharePoint knowledge source", url: "https://learn.microsoft.com/en-us/azure/search/agentic-knowledge-source-how-to-sharepoint-indexed" },
    ],
    relatedPost: "foundry-iq-sharepoint-permissions-and-revocation",
  },
  {
    product: "Foundry IQ",
    feature: "OneLake item-level permission preservation",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Microsoft Foundry blog: Foundry IQ knowledge graphs", url: "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/foundry-iq-introducing-knowledge-graphs-engineered-for-agents/4572683" },
      { title: "Microsoft Learn: What's new in Foundry IQ", url: "https://learn.microsoft.com/en-us/azure/search/whats-new" },
      { title: "Microsoft Learn: Preserve OneLake permissions", url: "https://learn.microsoft.com/en-us/azure/search/search-indexer-onelake-permissions" },
    ],
    relatedPost: "foundry-iq-sharepoint-permissions-and-revocation",
  },
  {
    product: "Azure AI Gateway",
    feature: "Standalone gateway service for models and MCP tools",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Azure Integration Services blog: Azure AI Gateway is now GA", url: "https://techcommunity.microsoft.com/blog/integrationsonazureblog/azure-ai-gateway-is-now-generally-available-ship-faster-stay-in-control/4572644" },
      { title: "Azure Integration Services blog: What's new in API Management", url: "https://techcommunity.microsoft.com/blog/integrationsonazureblog/whats-new-in-azure-api-management-at-microsoft-ignite-2026/4574194" },
      { title: "Microsoft Learn: What is AI Gateway?", url: "https://learn.microsoft.com/en-us/azure/ai-gateway/overview" },
    ],
    relatedPost: "agent-controls-azure-ai-gateway-microsoft-agent-365",
  },
  {
    product: "Azure Agent Grid",
    feature: "Identity-based network security and policy for AI agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Learn: What is Azure Agent Grid?", url: "https://learn.microsoft.com/en-us/azure/agent-grid/overview" },
      { title: "Azure Networking blog: Introducing Agent Grid", url: "https://techcommunity.microsoft.com/blog/azurenetworkingblog/introducing-agent-grid/4573407" },
    ],
    relatedPost: "testing-azure-agent-grid-and-aks-agent-sandbox",
  },
  {
    product: "Azure Kubernetes Service",
    feature: "Agent Sandbox extension for VM-isolated agent code",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Learn: Agent Sandbox cluster extension", url: "https://learn.microsoft.com/en-us/azure/aks/agent-sandbox-cluster-extension" },
      { title: "Apps on Azure blog: AKS at Microsoft Ignite 2026", url: "https://techcommunity.microsoft.com/blog/appsonazureblog/run-models-and-agents-on-your-own-kubernetes-clusters-aks-at-microsoft-ignite-20/4573912" },
    ],
    relatedPost: "testing-azure-agent-grid-and-aks-agent-sandbox",
  },
  {
    product: "Azure Kubernetes Service",
    feature: "Pod Snapshot cluster extension",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Apps on Azure blog: AKS at Microsoft Ignite 2026", url: "https://techcommunity.microsoft.com/blog/appsonazureblog/run-models-and-agents-on-your-own-kubernetes-clusters-aks-at-microsoft-ignite-20/4573912" },
      { title: "Microsoft Learn: Pod snapshot cluster extension (preview)", url: "https://learn.microsoft.com/en-us/azure/aks/pod-snapshot-cluster-extension" },
      { title: "Azure Updates: Public Preview: Pod snapshot cluster extension", url: "https://azure.microsoft.com/en-us/updates?id=580921" },
    ],
    relatedPost: "testing-azure-agent-grid-and-aks-agent-sandbox",
  },
  {
    product: "Microsoft Copilot Studio",
    feature: "CLI to build agents and workflows locally and publish them",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Copilot Managed Runtime blog: Now generally available", url: "https://techcommunity.microsoft.com/blog/copilot-managed-runtime-blog/copilot-managed-runtime-is-now-generally-available-with-additional-new-preview-f/4571846" },
      { title: "Microsoft Learn: Develop Copilot Studio agents with the CLI", url: "https://learn.microsoft.com/en-us/microsoft-365/copilot-managed-runtime/developer/agents/cli/?view=o365-worldwide" },
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
    ],
    relatedPost: "production-write-gates-for-copilot-studio-agents-and-mcp",
  },
  {
    product: "Microsoft Copilot Studio",
    feature: "App creation, hosted on Copilot Managed Runtime",
    status: "GA",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Dynamics 365 blog: Introducing Dynamics 365 in Copilot", url: "https://www.microsoft.com/en-us/dynamics-365/blog/business-leader/2026/11/17/microsoft-ignite-2026-introducing-dynamics-365-in-copilot/" },
      { title: "Copilot Studio blog: Build and manage business processes", url: "https://www.microsoft.com/en-us/copilot/blog/copilot-studio/build-and-manage-business-processes-with-microsoft-copilot-studio/" },
    ],
    relatedPost: "production-write-gates-for-copilot-studio-agents-and-mcp",
  },
  {
    product: "Work IQ",
    feature: "Listen event subscriptions for agents",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Microsoft Learn: Work IQ Listen developer guide", url: "https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/listen" },
      { title: "Azure blog: Introducing the new Microsoft IQ", url: "https://azure.microsoft.com/en-us/blog/introducing-the-new-microsoft-iq-putting-your-organizations-intelligence-to-work-in-every-agent/" },
    ],
  },
  {
    product: "Work IQ",
    feature: "Agent policy governance with human approval",
    status: "Preview",
    announced: "2026-11-17",
    lastVerified: "2026-11-30",
    sources: [
      { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
      { title: "Azure blog: Introducing the new Microsoft IQ", url: "https://azure.microsoft.com/en-us/blog/introducing-the-new-microsoft-iq-putting-your-organizations-intelligence-to-work-in-every-agent/" },
      { title: "Microsoft 365 blog: What's new in Work IQ at Ignite 2026", url: "https://techcommunity.microsoft.com/blog/microsoft_365blog/whats-new-in-work-iq-at-ignite-2026-agents-that-get-work-done/4572219" },
    ],
  },
];

const DATE = /^\d{4}-\d{2}-\d{2}$/u;
const NOTE_MAX = 40;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** "Microsoft Entra" + "Agent ID for local agents" -> "microsoft-entra-agent-id-for-local-agents". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 80)
    .replace(/-+$/u, "");
}

export function announcementAnchor(announcement: Pick<IgniteAnnouncement, "product" | "feature" | "anchor">): string {
  return announcement.anchor ?? slugify(`${announcement.product} ${announcement.feature}`);
}

function isDate(value: string): boolean {
  return DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

/** What is wrong with a list of rows (and its updated date), if anything: one message per problem. */
export function trackerProblems(
  announcements: readonly IgniteAnnouncement[],
  updated: string | null,
): string[] {
  const problems: string[] = [];
  const anchors = new Set<string>();
  for (const row of announcements) {
    const anchor = announcementAnchor(row);
    const name = `${row.product}: ${row.feature}`;
    if (!row.product.trim() || !row.feature.trim()) problems.push(`${name}: product and feature are required`);
    if (!SLUG.test(anchor)) problems.push(`${name}: the anchor "${anchor}" is not lowercase words joined by dashes`);
    if (anchors.has(anchor)) problems.push(`${name}: the anchor "${anchor}" is used twice`);
    anchors.add(anchor);
    if (!(ANNOUNCEMENT_STATUSES as readonly string[]).includes(row.status)) problems.push(`${name}: unknown status ${row.status}`);
    if (row.note !== undefined && (!row.note.trim() || row.note.length > NOTE_MAX || /[<>]/u.test(row.note))) {
      problems.push(`${name}: a note is plain text of 1 to ${NOTE_MAX} characters`);
    }
    if (!isDate(row.announced)) problems.push(`${name}: announced must be a YYYY-MM-DD date`);
    if (row.sources.length === 0) problems.push(`${name}: at least one official source is required`);
    for (const source of row.sources) {
      let url: URL | undefined;
      try {
        url = new URL(source.url);
      } catch {
        url = undefined;
      }
      if (url?.protocol !== "https:") problems.push(`${name}: the source "${source.title}" must be an https link`);
      if (!source.title.trim()) problems.push(`${name}: a source has no title`);
    }
    if (row.relatedPost !== undefined && !SLUG.test(row.relatedPost)) {
      problems.push(`${name}: relatedPost must be a post slug`);
    }
    if (updated && isDate(row.announced) && row.announced > updated) {
      problems.push(`${name}: announced after the list was last updated (${updated})`);
    }
    if (row.lastVerified !== undefined) {
      if (!isDate(row.lastVerified)) {
        problems.push(`${name}: lastVerified must be a YYYY-MM-DD date`);
      } else if (isDate(row.announced) && row.lastVerified < row.announced) {
        problems.push(`${name}: lastVerified is before the day it was announced`);
      } else if (updated && row.lastVerified > updated) {
        // Checking a row changes the list: IGNITE_2026_UPDATED moves with it.
        problems.push(`${name}: lastVerified is after the list was last updated (${updated})`);
      }
    }
  }
  if (announcements.length > 0 && (!updated || !isDate(updated))) {
    problems.push("IGNITE_2026_UPDATED must be the YYYY-MM-DD day the rows last changed");
  }
  return problems;
}

/**
 * When the Ignite 2026 hub last changed: its newest post's publication or update, or the day the
 * tracker rows last changed, whichever is later. The one date for the hub: its visible "Updated",
 * its dateModified, the home page's "Now tracking" and the sitemap all use it.
 */
export function igniteHubUpdated(
  posts: readonly Pick<BlogPostMeta, "title" | "tags" | "publishedAt" | "updatedAt">[],
  trackerUpdated: string | null = IGNITE_2026_ANNOUNCEMENTS.length > 0 ? IGNITE_2026_UPDATED : null,
): Date | undefined {
  const times = posts
    .filter(isIgnite2026)
    .map((post) => Date.parse(post.updatedAt ?? post.publishedAt))
    .filter((time) => !Number.isNaN(time));
  if (trackerUpdated && isDate(trackerUpdated)) times.push(Date.parse(`${trackerUpdated}T00:00:00Z`));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}
