/**
 * Facts about Jatin Madan shared by the page components, the metadata and the
 * JSON-LD (src/lib/structuredData.ts). Keep facts here, not in components, so
 * the visible page and the structured data can never disagree.
 */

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
export const RESUME_PATH = "/resume.pdf";
/** The writing feed (src/app/blog/rss.xml/route.ts). */
export const RSS_PATH = "/blog/rss.xml";

export interface SocialProfile {
  id: "linkedin" | "github" | "youtube" | "x";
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
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCBr5dcWxXgJqptb3X6SmZdg",
    description: "Tutorials and talks",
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
      "Designing enterprise AI security frameworks aligned to the OWASP Top 10 for Agentic Applications and MITRE ATLAS, plus Azure Policy and AI configuration controls for Copilot Studio, Microsoft Foundry, Purview, Agent365, and Agent ID.",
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

export const YEARS_EXPERIENCE = "7+";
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
  "Frontier Threat Defense",
] as const;

/* ------------------------------------------------------------------ */
/* Certifications                                                      */
/* ------------------------------------------------------------------ */

export type CertificationLevel = "Expert" | "Associate" | "Specialty" | "Fundamentals" | "Architect";

export interface Certification {
  title: string;
  image: string;
  url: string;
  level: CertificationLevel;
  program: "Microsoft" | "Claude";
}

export const CERTIFICATIONS: readonly Certification[] = [
  {
    title: "Azure Solutions Architect Expert",
    image:
      "https://images.credly.com/size/220x220/images/987adb7e-49be-4e24-b67e-55986bd3fe66/azure-solutions-architect-expert-600x600.png",
    url: "https://www.credly.com/badges/92c88312-dc65-42d5-9a4f-6825ec0011f5/public_url",
    level: "Expert",
    program: "Microsoft",
  },
  {
    title: "DevOps Engineer Expert",
    image:
      "https://images.credly.com/size/220x220/images/c3ab66f8-5d59-4afa-a6c2-0ba30a1989ca/CERT-Expert-DevOps-Engineer-600x600.png",
    url: "https://www.credly.com/badges/7dd94eb7-6b29-4a57-a97f-049bd5b6c4bb/public_url",
    level: "Expert",
    program: "Microsoft",
  },
  {
    title: "Azure Security Engineer Associate",
    image:
      "https://images.credly.com/size/220x220/images/1ad16b6f-2c71-4a2e-ae74-ec69c4766039/azure-security-engineer-associate600x600.png",
    url: "https://www.credly.com/badges/26cd122f-3967-425b-a4aa-ec60b527ef5a/public_url",
    level: "Associate",
    program: "Microsoft",
  },
  {
    title: "Azure Developer Associate",
    image:
      "https://images.credly.com/size/220x220/images/63316b60-f62d-4e51-aacc-c23cb850089c/azure-developer-associate-600x600.png",
    url: "https://www.credly.com/badges/32cd499a-fc06-477f-936b-c8244776afee/public_url",
    level: "Associate",
    program: "Microsoft",
  },
  {
    title: "Azure Data Engineer Associate",
    image:
      "https://images.credly.com/size/220x220/images/61542181-0e8d-496c-a17c-3d4bf590eda1/azure-data-engineer-associate-600x600.png",
    url: "https://www.credly.com/badges/d304ae45-901a-4aa9-ab1d-7a893abb626c/public_url",
    level: "Associate",
    program: "Microsoft",
  },
  {
    title: "Azure Network Engineer Associate",
    image:
      "https://images.credly.com/size/220x220/images/c3a2e51d-7984-48cc-a4cb-88d4e8487037/azure-network-engineer-associate-600x600.png",
    url: "https://www.credly.com/badges/bb271826-a1c5-4346-8e54-2cfeb50122f3/public_url",
    level: "Associate",
    program: "Microsoft",
  },
  {
    title: "Azure Database Administrator Associate",
    image:
      "https://images.credly.com/size/220x220/images/edc0b0d8-55ec-4dfe-9353-22c1bc4e07e8/azure-database-administrator-associate-600x600.png",
    url: "https://www.credly.com/badges/a733ddd5-7695-44fb-8b72-475bd6e36c29/public_url",
    level: "Associate",
    program: "Microsoft",
  },
  {
    title: "Azure IoT Developer Specialty",
    image:
      "https://images.credly.com/size/220x220/images/2711b780-c3f1-4678-a9ae-f6c49c379189/specialty-azure-iot-developer-600x600.png",
    url: "https://www.credly.com/badges/075f68ba-fbba-4955-9c12-5b87ad79f28a/public_url",
    level: "Specialty",
    program: "Microsoft",
  },
  {
    title: "Azure AI Fundamentals",
    image:
      "https://images.credly.com/size/220x220/images/4136ced8-75d5-4afb-8677-40b6236e2672/azure-ai-fundamentals-600x600.png",
    url: "https://www.credly.com/badges/c6f59eaa-1176-48ec-b63a-e055c637c594/public_url",
    level: "Fundamentals",
    program: "Microsoft",
  },
  {
    title: "Azure Data Fundamentals",
    image:
      "https://images.credly.com/size/220x220/images/70eb1e3f-d4de-4377-a062-b20fb29594ea/azure-data-fundamentals-600x600.png",
    url: "https://www.credly.com/badges/bb44ff32-d777-46d3-b465-9c07fa3147ff/public_url",
    level: "Fundamentals",
    program: "Microsoft",
  },
  {
    title: "Azure Fundamentals",
    image: "https://images.credly.com/size/220x220/images/be8fcaeb-c769-4858-b567-ffaaa73ce8cf/image.png",
    url: "https://www.credly.com/badges/a08f1a61-3623-4c4f-b81f-af0e3d399525/public_url",
    level: "Fundamentals",
    program: "Microsoft",
  },
  {
    title: "Claude Certified Associate — Foundations",
    image: "https://images.credly.com/size/220x220/images/a6387cbd-5ac1-4894-833a-da2cbc28587e/blob",
    url: "https://www.credly.com/badges/6c088338-6b6b-4335-8937-1c1ffcfe0df9/public_url",
    level: "Associate",
    program: "Claude",
  },
  {
    title: "Claude Certified Architect — Foundations",
    image: "https://images.credly.com/size/220x220/images/f2040db3-3904-4240-8966-e87b1510bea0/blob",
    url: "https://www.credly.com/badges/61e29a6f-f63e-4519-aa36-1dfda2091590/public_url",
    level: "Architect",
    program: "Claude",
  },
];

export const CERTIFICATION_COUNTS = {
  total: CERTIFICATIONS.length,
  microsoft: CERTIFICATIONS.filter((c) => c.program === "Microsoft").length,
  claude: CERTIFICATIONS.filter((c) => c.program === "Claude").length,
} as const;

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
    period: "Sept 2023 — Dec 2024",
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
    period: "July 2016 — June 2020",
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
}

export const PAPERS: readonly Paper[] = [
  {
    title: "HCS: A Hybrid Data Security Enhancing Model Based on Cryptography Algorithms",
    venue: "Springer LNSS — 4th AICT&C 2022",
    status: "Accepted",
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
    status: "Presented",
    abstract:
      "Proposes a face-recognition-based chatbot using NLP and ML (Local Binary Patterns, HAAR) for personalized question-answering with biometric identification.",
  },
  {
    title: "Integrating Big Data and Cloud Computing",
    venue: "Taylor & Francis (CRC Press)",
    status: "Chapter Accepted",
    abstract:
      "Surveys big data implementation in cloud computing, covering analytics, integration technologies, security considerations, and Hadoop.",
  },
  {
    title: "Analyzing and Evaluating IoT Platforms for Smart Cities",
    venue: "Taylor & Francis (CRC Press)",
    status: "Chapter Accepted",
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
          "Directed the Okta-to-Entra migration workstream for approximately 2,000 application instances, establishing Power BI and SharePoint reporting for executive visibility and delivery governance",
          "Spearheaded Microsoft Entra External ID rollout, orchestrating the migration of applications, users, and groups into a production-ready customer identity platform",
          "Designed Okta-to-Entra migration accelerators to copy applications, users, groups, and policies into Entra ID and Entra External ID tenants, reducing friction for IDP modernization programs",
          "Standardized SSO and user-flow patterns across SAML, OIDC, and native authentication workloads to reduce migration risk and accelerate onboarding",
          "Delivered critical External ID capabilities including JIT migration, native authentication, WAF, tenant monitoring, alerting, and MFA to strengthen security posture from day one",
          "Architected hybrid identity infrastructure with Application Proxy, Entra ID Connect, firewall, F5 load balancing, and DNS routing for secure and seamless application access",
          "Implemented domain hints and HRD policies that streamlined sign-in journeys and reduced user friction across migrated applications",
          "Built Azure Policy and AI configuration controls for Copilot Studio, Microsoft Foundry, Purview, Agent365, and Agent ID to improve enterprise AI governance and guardrail enforcement",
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
        period: "Jun 2023 — Dec 2024",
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
        title: "Business Technology Solutions Associate Consultant",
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
        title: "Azure Architect",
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
      "Entra ID Connect",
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
    items: ["Copilot Studio", "Microsoft Foundry", "Agent365", "Agent ID", "Agentic Workflows"],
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
/* Talks                                                               */
/* ------------------------------------------------------------------ */

/** Talks and tutorials live on the YouTube channel (SOCIAL_PROFILES); speaking requests go to EMAIL. */
export const SPEAKING = "Open to speaking engagements";
