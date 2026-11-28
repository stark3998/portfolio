import Section from "./Section";

interface Role {
  period: string;
  title: string;
  location: string;
  description: string;
  highlights: string[];
  status: "current" | "completed";
  promotion?: boolean;
}

interface CompanyGroup {
  company: string;
  overallPeriod: string;
  roles: Role[];
}

const experience: CompanyGroup[] = [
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

/** The current role shows its first highlights; every other role folds them away. */
const OPEN_HIGHLIGHTS = 5;

function RoleHighlights({ role, open }: { role: Role; open: boolean }) {
  if (role.highlights.length === 0) return null;
  if (open) {
    const shown = role.highlights.slice(0, OPEN_HIGHLIGHTS);
    const more = role.highlights.slice(OPEN_HIGHLIGHTS);
    return (
      <>
        <ul className="bullets t-small mt-4">
          {shown.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
        {more.length > 0 ? (
          <details className="disclosure mt-3">
            <summary>
              <span className="when-closed">Show {more.length} more highlights</span>
              <span className="when-open">Hide {more.length} highlights</span>
            </summary>
            <ul className="bullets t-small mt-3">
              {more.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </>
    );
  }
  return (
    <details className="disclosure mt-2">
      <summary>
        <span className="when-closed">
          Show {role.highlights.length} highlight{role.highlights.length === 1 ? "" : "s"}
        </span>
        <span className="when-open">Hide highlights</span>
      </summary>
      <ul className="bullets t-small mt-3">
        {role.highlights.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
    </details>
  );
}

function RoleEntry({ role, open }: { role: Role; open: boolean }) {
  return (
    <li className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
      <div className="t-meta">
        <p className="font-medium text-ink">{role.period}</p>
        <p>{role.location}</p>
      </div>
      <div className="min-w-0">
        <h4 className="t-h3">{role.title}</h4>
        {role.status === "current" || role.promotion ? (
          <p className="t-label mt-1.5 flex flex-wrap gap-x-3">
            {role.status === "current" ? <span className="font-semibold text-seal">Current role</span> : null}
            {role.promotion ? <span>Promoted</span> : null}
          </p>
        ) : null}
        <p className="mt-2">{role.description}</p>
        <RoleHighlights role={role} open={open} />
      </div>
    </li>
  );
}

export default function Experience() {
  return (
    <Section
      id="experience"
      title="Experience"
      intro="Six roles at Deloitte since January 2020, alongside work with UC Irvine, ZS and IIT Bombay, and two early internships."
    >
      <div className="grid gap-12">
        {experience.map((group) => {
          const multi = group.roles.length > 1;
          return (
            <article key={group.company} aria-labelledby={`exp-${slugify(group.company)}`}>
              <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-rule-strong/70 pb-3">
                <h3 id={`exp-${slugify(group.company)}`} className="t-h3 text-[1.375rem] sm:text-[1.5rem]">
                  {group.company}
                </h3>
                {multi ? (
                  <p className="t-meta">
                    {group.overallPeriod}, {group.roles.length} roles
                  </p>
                ) : null}
              </header>
              <ol className="ruled-list">
                {group.roles.map((role) => (
                  <RoleEntry key={role.title + role.period} role={role} open={role.status === "current"} />
                ))}
              </ol>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
