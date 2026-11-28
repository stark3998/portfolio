import Link from "next/link";
import { EMAIL, LOCATION, PERSON_NAME, RESUME_PATH, RSS_PATH, SOCIAL_PROFILES } from "@/lib/profile";
import { EDITORIAL_PATH } from "@/lib/editorial";
import { IGNITE_PATH, TOPICS } from "@/lib/topics";
import { ExternalMark } from "./ExternalMark";

const SITE_LINKS = [
  { href: "/work", label: "Work" },
  { href: "/blog", label: "Writing" },
  { href: "/frontier-threat-defense", label: "Frontier Threat Defense" },
  { href: "/ai", label: "AI artifacts" },
  { href: "/about", label: "About" },
  { href: EDITORIAL_PATH, label: "Editorial standards" },
  { href: "/contact", label: "Contact" },
] as const;

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-rule bg-mist">
      <div className="page-container grid grid-cols-2 gap-x-6 gap-y-10 py-14 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] lg:gap-12">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <p className="t-h3">{PERSON_NAME}</p>
          <p className="t-small mt-2 max-w-sm text-ink-muted">
            Enterprise AI security and Microsoft Entra identity. Based in {LOCATION.label}.
          </p>
          <a href={`mailto:${EMAIL}`} className="link t-ui mt-4 inline-block text-ink">
            {EMAIL}
          </a>
        </div>

        <nav aria-labelledby="footer-site">
          <h2 id="footer-site" className="t-label">
            On this site
          </h2>
          <ul className="t-ui mt-3 grid gap-2">
            {SITE_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="link-quiet text-ink">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={RESUME_PATH} target="_blank" rel="noopener" className="link-quiet text-ink">
                Résumé (PDF)
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-topics">
          <h2 id="footer-topics" className="t-label">
            Topics
          </h2>
          <ul className="t-ui mt-3 grid gap-2">
            {TOPICS.map((topic) => (
              <li key={topic.id}>
                <Link href={`/topics/${topic.id}`} className="link-quiet text-ink">
                  {topic.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href={IGNITE_PATH} className="link-quiet text-ink">
                Ignite 2026
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-follow">
          <h2 id="footer-follow" className="t-label">
            Follow
          </h2>
          <ul className="t-ui mt-3 grid gap-2">
            {SOCIAL_PROFILES.map((profile) => (
              <li key={profile.id}>
                <a
                  href={profile.href}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="link-quiet inline-flex items-center text-ink"
                  data-track="social"
                  data-track-platform={profile.id}
                  data-track-location="footer"
                >
                  {profile.label}
                  <ExternalMark />
                </a>
              </li>
            ))}
            <li>
              <a href={RSS_PATH} className="link-quiet text-ink">
                RSS feed
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="page-container">
        <div className="border-t border-rule py-6">
          <p className="t-meta">
            © {year} {PERSON_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}
