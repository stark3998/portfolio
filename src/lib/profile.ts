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
