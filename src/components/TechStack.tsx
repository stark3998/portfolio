import Section from "./Section";

interface TechCategory {
  name: string;
  items: string[];
}

const stack: TechCategory[] = [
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

export default function TechStack() {
  return (
    <Section
      id="tech-stack"
      title="Tools and platforms"
      intro="Centered on identity modernization, enterprise AI governance, hybrid access, and the automation that keeps cloud security and agentic delivery programs running."
    >
      <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
        {stack.map((category) => (
          <div key={category.name} className="border-t border-rule pt-4">
            <dt className="t-h4">{category.name}</dt>
            <dd className="t-small mt-2 text-ink-muted">{category.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
