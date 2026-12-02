/**
 * Facts about Jatin Madan shared by the page components, the metadata and the
 * JSON-LD (src/lib/structuredData.ts). Keep facts here, not in components, so
 * the visible page and the structured data can never disagree.
 */
import type { TopicId } from "./topics.ts";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://jatinmadan.com").replace(/\/+$/, "");

export const PERSON_NAME = "Jatin Madan";
export const JOB_TITLES = ["Engineering Manager 2", "Enterprise AI Program Architect"] as const;
export const EMPLOYER = "Deloitte";
export const LOCATION = {
  label: "Seattle, Washington",
  locality: "Seattle",
  region: "WA",
  country: "US",
} as const;
export const EMAIL = "jatinmadan39@gmail.com";
/** The résumé, built from the facts in this file by scripts/build-resume.mjs (public/resume.pdf). */
export const RESUME_PATH = "/resume.pdf";
/** Shown in the footer of every page and in the author box of every article. */
export const DISCLAIMER = `Personal site. Views are my own and do not represent ${EMPLOYER} or its clients.`;
/**
 * When /about became the profile page (ISO 8601 date and time, UTC): its ProfilePage dateCreated.
 * Google's ProfilePage takes a DateTime; Search Console flags a bare date as "Invalid datetime value".
 */
export const PROFILE_PAGE_CREATED = "2026-11-28T16:16:37Z";
/**
 * When the facts in this file last changed (ISO 8601 date and time, UTC): /about's ProfilePage
 * dateModified and its sitemap lastmod. Update it with the facts, to the time of the change
 * (`date -u +%Y-%m-%dT%H:%M:%SZ`), never to a bare date.
 */
export const PROFILE_UPDATED = "2026-11-29T10:35:03Z";
/** The writing feed (src/app/blog/rss.xml/route.ts). */
export const RSS_PATH = "/blog/rss.xml";

export interface SocialProfile {
  id: "linkedin" | "github" | "x";
  label: string;
  href: string;
  description: string;
}

export const SOCIAL_PROFILES: readonly SocialProfile[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/jatin39/",
    description: "Connect professionally",
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/stark3998",
    description: "Repositories and open-source work",
  },
  {
    id: "x",
    label: "X (Twitter)",
    href: "https://twitter.com/jatumadan",
    description: "Updates",
  },
];

export function socialProfile(id: SocialProfile["id"]): SocialProfile {
  const profile = SOCIAL_PROFILES.find((p) => p.id === id);
  if (!profile) throw new Error(`Unknown social profile ${id}`);
  return profile;
}

/** The X handle that matches the linked profile above. */
export const X_HANDLE = "@jatumadan";

/* ------------------------------------------------------------------ */
/* Focus areas                                                         */
/* ------------------------------------------------------------------ */

export interface FocusArea {
  title: string;
  /** Short form for the proof strip. */
  short: string;
  description: string;
}

export const FOCUS_AREAS: readonly FocusArea[] = [
  {
    title: "AI Security & Governance",
    short: "AI security and governance",
    description:
      "Designing enterprise AI security frameworks aligned to the OWASP Top 10 for Agentic Applications and MITRE ATLAS, plus Azure Policy and AI configuration controls for Copilot Studio, Microsoft Foundry, Purview, Agent 365, and Agent ID.",
  },
  {
    title: "Identity Modernization",
    short: "Microsoft Entra identity modernization",
    description:
      "Migrating enterprise applications from Okta to Entra ID and Entra External ID with SSO, MFA, HRD, JIT user migration, hybrid identity patterns, and accelerator-led onboarding.",
  },
  {
    title: "Cloud Security Architecture",
    short: "Cloud security architecture",
    description:
      "Designing secure Azure and hybrid architectures with strong tenant controls, secure ingress, network boundaries, and resilient identity-aware access.",
  },
  {
    title: "Agentic Systems & Automation",
    short: "Agentic systems and automation",
    description:
      "Building multi-agent systems on the Microsoft Agent Framework and Azure AI Foundry Agent Service (SecOps threat detection, SIEM remediation, and MCP-based automation) alongside executive reporting and operational coordination.",
  },
];

/** When the career began: the first Deloitte role, January 2020 (YYYY-MM). */
export const CAREER_START = "2020-01";

/** Whole years from a YYYY-MM start to a day. */
export function yearsSince(start: string, on: Date = new Date()): number {
  const [year, month] = start.split("-").map(Number);
  const months = (on.getUTCFullYear() - year) * 12 + (on.getUTCMonth() + 1 - month);
  return Math.floor(months / 12);
}

/** "January 2020": the career start as the pages say it. */
export const CAREER_START_LABEL = new Date(`${CAREER_START}-01T00:00:00Z`).toLocaleDateString("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Full years of experience since CAREER_START ("6+"), worked out when the page renders. */
export const YEARS_EXPERIENCE = `${yearsSince(CAREER_START)}+`;

/**
 * The Okta-to-Entra migration, stated the same way everywhere: a workstream Jatin directed, for
 * about 2,000 application instances (the current role's first highlight, and the first line of the
 * home page's "What I work on").
 */
export const MIGRATION = {
  line: "Directed the Okta-to-Entra migration workstream for approximately 2,000 application instances",
} as const;
export const SECURITY_FRAMEWORKS = ["OWASP ASI", "CIS", "MCSB"] as const;

/** Topics for schema.org `knowsAbout` and the page keywords. */
export const KNOWS_ABOUT = [
  "Enterprise AI security",
  "AI governance",
  "Agentic AI security",
  "OWASP Top 10 for Agentic Applications",
  "MITRE ATLAS",
  "Microsoft Entra ID",
  "Microsoft Entra External ID",
  "Identity modernization",
  "Okta to Entra ID migration",
  "Hybrid identity",
  "Azure security architecture",
  "Azure Policy",
  "Copilot Studio",
  "Microsoft Foundry",
  "Microsoft Purview",
  "Microsoft Sentinel",
  "Cloud security",
] as const;

/* ------------------------------------------------------------------ */
/* Certifications                                                      */
/* ------------------------------------------------------------------ */

export type CertificationLevel = "Expert" | "Associate" | "Specialty" | "Fundamentals" | "Architect";

export interface Certification {
  title: string;
  /** The badge, self-hosted at 128 px (scripts/build-badge-images.mjs writes public/badges/). */
  image: string;
  /** The badge on Credly, where it can be verified. */
  url: string;
  level: CertificationLevel;
  program: "Microsoft" | "Claude";
  /** The year it was earned. */
  earned: number;
  /** The day it expires or expired (YYYY-MM-DD), as Credly records it; unset when it does not expire. */
  expires?: string;
}

/** Each certification as its Credly badge records it (issue and expiry dates from the badge). */
export const CERTIFICATIONS: readonly Certification[] = [
  {
    title: "Azure Solutions Architect Expert",
    image: "/badges/azure-solutions-architect-expert.webp",
    url: "https://www.credly.com/badges/e5667c86-88c2-4b14-9d88-2c982912b96a/public_url",
    level: "Expert",
    program: "Microsoft",
    earned: 2021,
    expires: "2024-02-21",
  },
  {
    title: "DevOps Engineer Expert",
    image: "/badges/devops-engineer-expert.webp",
    url: "https://www.credly.com/badges/eb520373-4d90-4897-93a5-1186b7d56c9f/public_url",
    level: "Expert",
    program: "Microsoft",
    earned: 2021,
    expires: "2024-05-16",
  },
  {
    title: "Azure Security Engineer Associate",
    image: "/badges/azure-security-engineer-associate.webp",
    url: "https://www.credly.com/badges/029a576d-919a-4c01-be8c-5ae781e046e8/public_url",
    level: "Associate",
    program: "Microsoft",
    earned: 2021,
    expires: "2024-03-28",
  },
  {
    title: "Azure Developer Associate",
    image: "/badges/azure-developer-associate.webp",
    url: "https://www.credly.com/badges/522a0c02-4f7f-4a1c-91df-483fa1d28489/public_url",
    level: "Associate",
    program: "Microsoft",
    earned: 2021,
    expires: "2024-03-13",
  },
  {
    title: "Azure Data Engineer Associate",
    image: "/badges/azure-data-engineer-associate.webp",
    url: "https://www.credly.com/badges/5e344635-ce0a-4d26-b708-57a16ebf80c7/public_url",
    level: "Associate",
    program: "Microsoft",
    earned: 2021,
    expires: "2022-10-24",
  },
  {
    title: "Azure Network Engineer Associate",
    image: "/badges/azure-network-engineer-associate.webp",
    url: "https://www.credly.com/badges/31ef256c-4bcf-4528-9e0f-37e96f397a5b/public_url",
    level: "Associate",
    program: "Microsoft",
    earned: 2022,
    expires: "2023-11-12",
  },
  {
    title: "Azure Database Administrator Associate",
    image: "/badges/azure-database-administrator-associate.webp",
    url: "https://www.credly.com/badges/3070c0e6-e6d3-449e-a1e4-e2c11f06dfb3/public_url",
    level: "Associate",
    program: "Microsoft",
    earned: 2021,
    expires: "2023-12-29",
  },
  {
    title: "Azure IoT Developer Specialty",
    image: "/badges/azure-iot-developer-specialty.webp",
    url: "https://www.credly.com/badges/ccfaa898-593c-422d-ad44-96fe143bb2e2/public_url",
    level: "Specialty",
    program: "Microsoft",
    earned: 2022,
    expires: "2023-04-22",
  },
  {
    title: "Azure AI Fundamentals",
    image: "/badges/azure-ai-fundamentals.webp",
    url: "https://www.credly.com/badges/cf615a3b-1c2b-4a68-897c-082d37532813/public_url",
    level: "Fundamentals",
    program: "Microsoft",
    earned: 2021,
  },
  {
    title: "Azure Data Fundamentals",
    image: "/badges/azure-data-fundamentals.webp",
    url: "https://www.credly.com/badges/edd181ac-3fb0-4f65-8e1f-29980512453e/public_url",
    level: "Fundamentals",
    program: "Microsoft",
    earned: 2021,
  },
  {
    title: "Azure Fundamentals",
    image: "/badges/azure-fundamentals.webp",
    url: "https://www.credly.com/badges/ec1d35a0-ab7b-4714-8d02-8905bc2e747c/public_url",
    level: "Fundamentals",
    program: "Microsoft",
    earned: 2021,
  },
  {
    title: "Claude Certified Associate — Foundations",
    image: "/badges/claude-certified-associate-foundations.webp",
    url: "https://www.credly.com/badges/6c088338-6b6b-4335-8937-1c1ffcfe0df9/public_url",
    level: "Associate",
    program: "Claude",
    earned: 2026,
    expires: "2027-08-04",
  },
  {
    title: "Claude Certified Architect — Foundations",
    image: "/badges/claude-certified-architect-foundations.webp",
    url: "https://www.credly.com/badges/61e29a6f-f63e-4519-aa36-1dfda2091590/public_url",
    level: "Architect",
    program: "Claude",
    earned: 2026,
    expires: "2027-08-28",
  },
];

/**
 * Whether a certification is current on a given day: it does not expire, or it has not expired yet.
 * Pages compute it when they render, so a badge that lapses reads "Expired" without an edit.
 */
export function isActive(cert: Pick<Certification, "expires">, on: Date = new Date()): boolean {
  return !cert.expires || on.getTime() <= Date.parse(`${cert.expires}T23:59:59Z`);
}

/** The certifications counted every way the pages state them. */
export function certificationCounts(on: Date = new Date()) {
  const active = CERTIFICATIONS.filter((cert) => isActive(cert, on));
  const microsoft = CERTIFICATIONS.filter((cert) => cert.program === "Microsoft");
  return {
    /** Ever earned. */
    total: CERTIFICATIONS.length,
    microsoft: microsoft.length,
    claude: CERTIFICATIONS.filter((cert) => cert.program === "Claude").length,
    active: active.length,
    activeMicrosoft: active.filter((cert) => cert.program === "Microsoft").length,
    activeClaude: active.filter((cert) => cert.program === "Claude").length,
    expired: CERTIFICATIONS.length - active.length,
    expiredMicrosoft: microsoft.length - active.filter((cert) => cert.program === "Microsoft").length,
  };
}

export const CERTIFICATION_COUNTS = certificationCounts();

/**
 * An exam passed whose certification is not granted yet. ISC2 grants the CISSP only once the
 * endorsement is approved and the first annual fee is paid, and its member policy lets only those
 * certified use the mark (https://www.isc2.org/Policies-Procedures/Member-Policies). Until then the
 * pages say the exam was passed and never use "CISSP" as a credential: not after the name, not
 * "CISSP certified" (test/site-content.test.ts and the smoke test hold them to it). Once granted,
 * it moves to CERTIFICATIONS with its Credly badge.
 */
export interface ExamPassed {
  /** The exam as the pages name it. */
  exam: string;
  /** The certification it leads to, in full. */
  certification: string;
  issuer: string;
  /** The month it was passed (YYYY-MM). */
  passed: string;
  /** The step still to come. */
  pending: string;
}

export const EXAMS_PASSED: readonly ExamPassed[] = [
  {
    exam: "CISSP",
    certification: "Certified Information Systems Security Professional",
    issuer: "ISC2",
    passed: "2026-11",
    pending: "endorsement pending",
  },
];

/** "November 2026": the month an exam was passed. */
export function examMonth(exam: ExamPassed): string {
  return new Date(`${exam.passed}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "Passed the CISSP exam in November 2026 (ISC2 endorsement pending)": an exam passed, in a sentence. */
export function examPassedSentence(exam: ExamPassed): string {
  return `Passed the ${exam.exam} exam in ${examMonth(exam)} (${exam.issuer} ${exam.pending})`;
}

/**
 * The words beside the badges under the name on the home page: the exams passed, and the Microsoft
 * certifications earned (most have lapsed, so they are counted as earned, never as current; /about
 * says which).
 */
export function headlineCredentials(): string[] {
  const microsoft = CERTIFICATIONS.filter((cert) => cert.program === "Microsoft").length;
  return [
    ...EXAMS_PASSED.map((exam) => `${exam.exam} exam passed`),
    ...(microsoft > 0 ? [`${microsoft} Microsoft certifications earned`] : []),
  ];
}

/**
 * The certification badges under the name on the home page, in order, as Jatin chose them: the
 * Azure expert certifications he earned and the Claude ones. They are shown as earned, without
 * dates, and each links to its Credly badge, where its status shows; /about lists every
 * certification with its dates. (No CISSP badge until ISC2 grants it: see ExamPassed.)
 */
export const HERO_BADGES: readonly string[] = [
  "Azure Solutions Architect Expert",
  "DevOps Engineer Expert",
  "Claude Certified Architect — Foundations",
  "Claude Certified Associate — Foundations",
];

/** HERO_BADGES as their certifications. */
export function heroBadges(): Certification[] {
  return HERO_BADGES.map((title) => {
    const cert = CERTIFICATIONS.find((candidate) => candidate.title === title);
    if (!cert) throw new Error(`HERO_BADGES names a certification profile.ts does not list: ${title}`);
    return cert;
  });
}

/* ------------------------------------------------------------------ */
/* Education                                                           */
/* ------------------------------------------------------------------ */

export interface EducationItem {
  institution: string;
  degree: string;
  period: string;
  location: string;
  gpa?: string;
  courses?: string[];
}

export const EDUCATION: readonly EducationItem[] = [
  {
    institution: "University of California, Irvine",
    degree: "Master of Computer Science",
    period: "Sep 2023 — Dec 2024",
    location: "Irvine, CA, USA",
    gpa: "4.0",
    courses: [
      "Cyber Security",
      "Parallel & Distributed Computing",
      "Artificial Intelligence",
      "Data Structures",
      "Algorithms",
      "Image Processing",
      "Machine Learning",
      "Deep Learning",
    ],
  },
  {
    institution: "Vellore Institute of Technology",
    degree: "B.Tech Computer Science and Engineering",
    period: "Jul 2016 — Jun 2020",
    location: "Vellore, India",
    gpa: "3.58",
  },
];

/* ------------------------------------------------------------------ */
/* Research                                                            */
/* ------------------------------------------------------------------ */

export interface Paper {
  title: string;
  venue: string;
  status: string;
  abstract: string;
  /** The published version (a DOI link), so the paper can be checked like a badge on Credly. */
  url?: string;
}

export const PAPERS: readonly Paper[] = [
  {
    title: "HCS: A Hybrid Data Security Enhancing Model Based on Cryptography Algorithms",
    venue: "Springer LNNS — 4th AICT&C 2022",
    status: "Published 2023",
    url: "https://doi.org/10.1007/978-981-19-9888-1_39",
    abstract:
      "Enhances data security at scale using cryptographic algorithms, Pan-Tompkins for QRS detection, and MLP for cardiac arrhythmia classification.",
  },
  {
    title: "Critical Analysis of Digital Forensics in Offense Investigation",
    venue: "Springer LNEE — 8th NCCS 2022",
    status: "Accepted",
    abstract:
      "Analyzes the digital forensics process and reviews the OSForensics tool, covering its features, implementation, and future directions.",
  },
  {
    title: "Intelligent and Personalized Factoid Question & Answer System",
    venue: "IEEE ICRITO 2022",
    status: "Published 2022",
    url: "https://doi.org/10.1109/ICRITO56286.2022.9964818",
    abstract:
      "Proposes a face-recognition-based chatbot using NLP and ML (Local Binary Patterns, HAAR) for personalized question-answering with biometric identification.",
  },
  {
    title: "Integrating Big Data and Cloud Computing",
    venue: "Taylor & Francis (CRC Press), Integration of Cloud Computing with Emerging Technologies",
    status: "Chapter, published 2023",
    url: "https://doi.org/10.1201/9781003341437-13",
    abstract:
      "Surveys big data implementation in cloud computing, covering analytics, integration technologies, security considerations, and Hadoop.",
  },
  {
    title: "Analyzing and Evaluating IoT and Cloud Platforms for Smart Cities",
    venue: "Taylor & Francis (CRC Press), Integration of Cloud Computing with Emerging Technologies",
    status: "Chapter, published 2023",
    url: "https://doi.org/10.1201/9781003341437-11",
    abstract:
      "Evaluates IoT applications in smart city contexts including transportation, healthcare, waste management, and defense.",
  },
];

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export interface Role {
  period: string;
  title: string;
  location: string;
  description: string;
  highlights: string[];
  status: "current" | "completed";
  promotion?: boolean;
}

export interface CompanyGroup {
  company: string;
  overallPeriod: string;
  roles: Role[];
}

export const EXPERIENCE: readonly CompanyGroup[] = [
  {
    company: "Deloitte",
    overallPeriod: "Jan 2020 — Present",
    roles: [
      {
        period: "Jun 2026 — Present",
        title: "Engineering Manager 2",
        location: "Seattle, WA",
        description:
          "Leading identity modernization, enterprise AI security governance, and cloud control engineering across Microsoft Entra, Azure, and agentic platforms.",
        highlights: [
          `${MIGRATION.line}, establishing Power BI and SharePoint reporting for executive visibility and delivery governance`,
          "Spearheaded Microsoft Entra External ID rollout, orchestrating the migration of applications, users, and groups into a production-ready customer identity platform",
          "Designed Okta-to-Entra migration accelerators to copy applications, users, groups, and policies into Entra ID and Entra External ID tenants, reducing friction for IDP modernization programs",
          "Standardized SSO and user-flow patterns across SAML, OIDC, and native authentication workloads to reduce migration risk and accelerate onboarding",
          "Delivered critical External ID capabilities including JIT migration, native authentication, WAF, tenant monitoring, alerting, and MFA to strengthen security posture from day one",
          "Architected hybrid identity infrastructure with Application Proxy, Entra Connect, firewall, F5 load balancing, and DNS routing for secure and seamless application access",
          "Implemented domain hints and HRD policies that streamlined sign-in journeys and reduced user friction across migrated applications",
          "Built Azure Policy and AI configuration controls for Copilot Studio, Microsoft Foundry, Purview, Agent 365, and Agent ID to improve enterprise AI governance and guardrail enforcement",
          "Designed an enterprise AI security and governance framework aligned to the OWASP Top 10 for Agentic Applications and MITRE ATLAS/ATT&CK, closing architecture gaps across agent identity, connector secrets, and human-in-the-loop controls",
          "Specified a six-agent, vendor-agnostic remediation pipeline (discovery correlation, risk-based prioritization, patch orchestration, remediation verification, continuous agentic pentest, machine-speed containment) sequenced across a 30/60/90-day rollout",
          "Deployed agentic solutions that automated client communication and project coordination workflows across Teams and Outlook",
          "Produced security gap assessments and remediation recommendations aligned to CIS, MCSB, and CISA, giving leadership a prioritized roadmap for posture improvement",
        ],
        status: "current",
        promotion: true,
      },
      {
        period: "Jan 2025 — Jun 2026",
        title: "Cloud Security Senior Consultant",
        location: "Seattle, WA",
        description: "Built multi-cloud security assessment and governance capabilities for cloud migration programs.",
        highlights: [
          "Engineered a multi-cloud security assessment capability that surfaced vulnerabilities and compliance gaps across tenant resources against NIST and CIS",
          "Defined cloud governance processes, operating procedures, and RACI models that gave migration programs clearer accountability and control boundaries",
        ],
        status: "completed",
        promotion: true,
      },
      {
        period: "Jun 2023 — Sep 2023",
        title: "Advisory Solution Advisor",
        location: "Gurugram, India",
        description:
          "Drove organizational IAM strategy development and led tabletop exercises for Microsoft Sentinel real-time alert response.",
        highlights: [
          "Built organizational IAM strategy frameworks to align identity governance with enterprise security objectives",
          "Led tabletop exercises for Microsoft Sentinel real-time alerts, improving incident response readiness and team coordination",
        ],
        status: "completed",
        promotion: true,
      },
      {
        period: "Jun 2022 — Jun 2023",
        title: "Advisory Associate Solution Advisor",
        location: "Gurugram, India",
        description:
          "Focused on identity modernization, controls assessment, and access automation across Azure platforms.",
        highlights: [
          "Automated IAM for PaaS databases and Kubernetes namespaces through Azure AD group-to-role mappings, improving consistency and least-privilege enforcement",
          "Performed Azure controls assessments against CIS 1.5 and Azure Security Benchmark v3, translating findings into actionable remediation priorities",
          "Supported client application migration to Azure Active Directory, helping modernize authentication and authorization patterns across the estate",
        ],
        status: "completed",
        promotion: true,
      },
      {
        period: "Aug 2020 — Jun 2022",
        title: "Advisory Analyst",
        location: "Hyderabad, India",
        description:
          "Delivered Azure automation, ETL reporting, tenant assessment tooling, and resource security controls.",
        highlights: [
          "Built ETL workflows with Azure services to power Power BI dashboards that improved client reporting and operational visibility",
          "Developed a dynamic Azure assessment tool that identified tenant-level security configuration and policy gaps at scale",
          "Contributed to application migrations toward Azure Active Directory to improve identity standardization and access governance",
          "Implemented automation to keep Azure resources aligned with required security baselines and reduce configuration drift",
        ],
        status: "completed",
        promotion: true,
      },
      {
        period: "Jan — Apr 2020",
        title: "Cyber Security Advisor Intern",
        location: "Hyderabad, India",
        description: "Built Azure security and compliance automation during an early cybersecurity internship.",
        highlights: [
          "Created ETL workflows with Azure Synapse and Azure SQL Server that enabled richer Power BI reporting and analysis",
          "Engineered an Azure DevOps extension to pre-scan Terraform templates for compliance, risk, and security issues before deployment",
          "Developed a proof of concept for workload migration aligned to China's data regulations, supporting early regulatory compliance planning",
        ],
        status: "completed",
      },
    ],
  },
  {
    company: "UC Irvine",
    overallPeriod: "Jan 2024 — Dec 2024",
    roles: [
      {
        period: "Jan 2024 — Dec 2024",
        title: "Data and Technology Fellow",
        location: "Irvine, CA",
        description:
          "Built an Apple Vision OS application enabling immersive remote development with SSH and VS Code Server.",
        highlights: [
          "Built a Vision OS application that enabled secure SSH connectivity to VS Code Servers inside an immersive developer environment",
          "Created a VR-native workflow that improved the accessibility and usability of remote development in spatial computing contexts",
          "Designed the SwiftUI experience to balance usability, responsiveness, and visual clarity for day-to-day developer tasks",
          "Integrated SSH libraries and executed end-to-end testing to raise connection reliability and overall application stability",
        ],
        status: "completed",
      },
    ],
  },
  {
    company: "ZS",
    overallPeriod: "Jun 2024 — Aug 2024",
    roles: [
      {
        period: "Jun 2024 — Aug 2024",
        title: "Business Technology Solutions Associate Consultant Intern",
        location: "Philadelphia, PA",
        description:
          "Designed Azure data engineering foundations for scalable ETL, analytics, governance, and secrets management.",
        highlights: [
          "Converted 3,000 Parquet tables to Delta tables using Apache Spark and Databricks, leveraging Delta's ACID transactions and scalable metadata handling to enhance data management efficiency",
          "Built a custom Docker image for Databricks clusters with preinstalled packages, reducing cluster run time by 14% by eliminating runtime installations",
          "Established Azure Data Lake foundations that gave the client a secure and scalable storage layer for analytics workloads",
          "Built Azure Data Factory pipelines that reduced manual data movement and improved the consistency of transformation workflows",
          "Implemented Unity Catalog and Azure Key Vault to strengthen governance, secrets management, and audit readiness",
        ],
        status: "completed",
      },
    ],
  },
  {
    company: "Indian Institute of Technology, Bombay",
    overallPeriod: "Jul 2020 — Sep 2020",
    roles: [
      {
        period: "Jul 2020 — Sep 2020",
        title: "Azure Architect Intern",
        location: "Mumbai, India",
        description: "Designed Azure-hosted collaboration and SSO solutions for IIT Bombay use cases.",
        highlights: [
          "Designed a video conferencing platform on Azure using Jitsi and BigBlueButton, combining VMSS, App Service, Storage Account, and Cosmos DB for scalable collaboration",
          "Created secure SSO API architecture for IIT Bombay applications using Azure App Service, Redis Cache, and Application Gateway",
          "Implemented CDN capabilities for deployed storage accounts to improve content delivery and end-user performance",
        ],
        status: "completed",
      },
    ],
  },
  {
    company: "Aam Aadmi Party",
    overallPeriod: "Jun 2019 — Aug 2019",
    roles: [
      {
        period: "Jun 2019 — Aug 2019",
        title: "Intern",
        location: "New Delhi, India",
        description: "Built data collection and preprocessing pipelines for citizen complaint analytics.",
        highlights: [
          "Built a social media scraping tool across Facebook, WhatsApp, and Twitter to support complaint analytics and Power BI reporting",
          "Created a preprocessing approach for bulk record updates using binning and partitioning to improve data handling efficiency",
        ],
        status: "completed",
      },
    ],
  },
  {
    company: "HPCL-Mittal Energy Limited",
    overallPeriod: "Apr 2018 — Jul 2018",
    roles: [
      {
        period: "Apr 2018 — Jul 2018",
        title: "Intern",
        location: "Punjab, India",
        description: "Supported SAP modernization and Azure deployment initiatives for enterprise workloads.",
        highlights: [
          "Supported deployment of SAP HANA and SAP BTP on Azure with customized modules aligned to organizational requirements",
        ],
        status: "completed",
      },
    ],
  },
];

/** How many roles EXPERIENCE lists. */
export const ROLE_COUNT = EXPERIENCE.reduce((count, group) => count + group.roles.length, 0);

/* ------------------------------------------------------------------ */
/* The current role on the home page                                   */
/* ------------------------------------------------------------------ */

/** The role held now: the newest role at the current employer. */
export const CURRENT_ROLE: Role = EXPERIENCE[0].roles[0];

/** A period as years: "Jun 2026 — Present" -> "2026 – now"; "Jan — Apr 2020" -> "2020". */
export function periodYears(period: string): string {
  const found = period.match(/\d{4}/gu) ?? [];
  const first = found[0];
  const last = /present/iu.test(period) ? "now" : found[found.length - 1];
  if (!first) return period;
  return first === last || !last ? first : `${first} – ${last}`;
}

/** One line on the current role: some of its highlights, shortened, with nothing added. */
export interface WorkPoint {
  text: string;
  /** The highlights of CURRENT_ROLE it shortens, as indexes. */
  from: readonly number[];
}

/** One part of the current role, as /about's focus area names it, with the topic hub where the writing on it is. */
export interface WorkArea {
  /** The FOCUS_AREAS title it stands for. */
  focus: string;
  /** The heading: that title in sentence case. */
  title: string;
  topic: TopicId;
  points: readonly WorkPoint[];
}

/**
 * The home page's "What I work on": the current role in three parts, each linked to its topic hub.
 * Every line shortens highlights of CURRENT_ROLE; test/site-content.test.ts checks each figure,
 * acronym and product name against the highlights it cites. Left off on purpose (they stay on
 * /about): highlights 2, 9 and 10, and the second half of highlight 8.
 */
export const WORK_AREAS: readonly WorkArea[] = [
  {
    focus: "Identity Modernization",
    title: "Identity modernization",
    topic: "identity",
    points: [
      { text: MIGRATION.line, from: [0] },
      {
        text: "Spearheaded the Microsoft Entra External ID rollout, delivering JIT migration, native authentication, MFA and WAF",
        from: [1, 4],
      },
      {
        text: "Standardized SSO across SAML, OIDC and native authentication, with HRD policies and domain hints",
        from: [3, 6],
      },
    ],
  },
  {
    focus: "AI Security & Governance",
    title: "AI security and governance",
    topic: "agents",
    points: [
      {
        text: "Designed an enterprise AI security and governance framework aligned to the OWASP Top 10 for Agentic Applications and MITRE ATLAS",
        from: [8],
      },
      {
        text: "Built Azure Policy and AI configuration controls for Copilot Studio, Microsoft Foundry, Purview, Agent 365 and Agent ID",
        from: [7],
      },
    ],
  },
  {
    focus: "Cloud Security Architecture",
    title: "Cloud security architecture",
    topic: "governance",
    points: [
      {
        text: "Architected hybrid identity infrastructure with Application Proxy, Entra Connect, F5 load balancing and DNS routing",
        from: [5],
      },
      {
        text: "Produced security gap assessments aligned to CIS, MCSB and CISA, giving leadership a prioritized roadmap",
        from: [11],
      },
    ],
  },
];

export interface CareerLine {
  /** periodYears() of the dates the line covers. */
  years: string;
  text: string;
}

/**
 * "Before this" on the home page: the record before the current role, newest first. The lines
 * follow the dates in EXPERIENCE and EDUCATION (Advisory Solution Advisor ended Sep 2023, the
 * master's ran Sep 2023 to Dec 2024, Cloud Security Senior Consultant began Jan 2025), and
 * test/site-content.test.ts checks each one against them.
 */
export const CAREER_BEFORE: readonly CareerLine[] = [
  { years: "2025 – 2026", text: "Cloud Security Senior Consultant, Deloitte" },
  { years: "2023 – 2024", text: "Master of Computer Science, UC Irvine, with a fellowship and a ZS internship" },
  { years: "2020 – 2023", text: "Four roles at Deloitte in India, from intern to Advisory Solution Advisor" },
];

/* ------------------------------------------------------------------ */
/* Tools and platforms                                                 */
/* ------------------------------------------------------------------ */

export interface ToolCategory {
  name: string;
  items: string[];
}

export const TOOLS: readonly ToolCategory[] = [
  {
    name: "Identity Platforms",
    items: [
      "Entra ID",
      "Entra External ID",
      "Okta",
      "Application Proxy",
      "Entra Connect",
      "SAML / OIDC",
      "Home Realm Discovery",
    ],
  },
  {
    name: "Security & Governance",
    items: ["Azure Policy", "CIS", "MCSB", "CISA", "MFA Policies", "WAF", "RBAC", "Purview"],
  },
  {
    name: "AI Platforms",
    items: ["Copilot Studio", "Microsoft Foundry", "Agent 365", "Agent ID", "Agentic Workflows"],
  },
  {
    name: "Agentic AI & Threat Detection",
    items: [
      "Microsoft Agent Framework",
      "Azure AI Foundry Agent Service",
      "MCP / FastMCP",
      "OWASP ASI Taxonomy",
      "MITRE ATLAS / ATT&CK",
      "Microsoft Sentinel",
      "Microsoft Defender XDR",
    ],
  },
  {
    name: "Cloud & Infrastructure",
    items: ["Azure", "AWS (S3, Lambda)", "Terraform", "Kubernetes", "Docker", "F5 Load Balancer", "DNS Routing"],
  },
  {
    name: "Data & Reporting",
    items: [
      "Power BI",
      "Azure Data Factory",
      "Databricks",
      "PySpark",
      "Azure Synapse",
      "Data Lake",
      "Cosmos DB",
      "Redis Cache",
      "SharePoint",
      "Azure SQL",
    ],
  },
  {
    name: "DevSecOps & Automation",
    items: [
      "Azure DevOps",
      "Git",
      "Jenkins",
      "Python",
      "PowerShell",
      "Security Automation",
      "Teams Automation",
      "Outlook Automation",
    ],
  },
  {
    name: "Languages",
    items: ["Python", "C#", "JavaScript", "Java", "SQL", "Bash", "HTML", "YAML"],
  },
  {
    name: "Frameworks & Libraries",
    items: ["Django", "ASP.NET", "Selenium", "Pandas", "NumPy", "OpenCV", "Scikit-Learn", "NLTK"],
  },
];

/* ------------------------------------------------------------------ */
/* Speaking                                                            */
/* ------------------------------------------------------------------ */

/** Speaking requests go to EMAIL. (No talks or tutorials are published yet: add a link once one is.) */
export const SPEAKING = "Open to speaking engagements";
