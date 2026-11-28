import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist on jatinmadan.com.",
  robots: { index: false, follow: true },
};

const destinations = [
  { href: "/", label: "Home", description: "Who I am and what I work on" },
  { href: "/work", label: "Work", description: "Apps I built for Entra identity and AI agents" },
  { href: "/blog", label: "Writing", description: "Articles on AI security, identity and cloud" },
  { href: "/ignite-2026", label: "Ignite 2026", description: "What shipped at Microsoft Ignite 2026" },
  {
    href: "/frontier-threat-defense",
    label: "Frontier Threat Defense",
    description: "Defending against adversaries that attack with AI",
  },
  { href: "/about", label: "About", description: "Experience, certifications and publications" },
  { href: "/contact", label: "Contact", description: "Email, LinkedIn and GitHub" },
] as const;

export default function NotFound() {
  return (
    <div className="page-container pb-24 pt-14 sm:pt-20">
      <div className="max-w-2xl">
        <p className="t-meta">Error 404</p>
        <h1 className="t-h1 mt-3">This page does not exist</h1>
        <p className="t-lede mt-6 text-ink-muted">
          The address may be mistyped, or the page has moved. One of these should get you where you were going.
        </p>
      </div>

      <nav aria-label="Suggested pages" className="mt-12 max-w-3xl">
        <ul className="ruled-list border-y border-rule">
          {destinations.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group grid gap-1 py-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:items-baseline sm:gap-6"
              >
                <span className="t-h4 underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-seal">
                  {item.label}
                </span>
                <span className="t-small text-ink-muted">{item.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
