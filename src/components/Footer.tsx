import Link from "next/link";
import { EMAIL, LOCATION, PERSON_NAME, RESUME_PATH, SOCIAL_PROFILES } from "@/lib/profile";
import { ExternalMark } from "./ExternalMark";

const SITE_LINKS = [
  { href: "/blog", label: "Writing" },
  { href: "/frontier-threat-defense", label: "Frontier Threat Defense" },
  { href: "/ai", label: "AI artifacts" },
  { href: "/contact", label: "Contact" },
] as const;

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-rule">
      <div className="page-container grid gap-10 py-14 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
        <div>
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
            <li>
              <a href="/blog/rss.xml" className="link-quiet text-ink">
                RSS feed
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-elsewhere">
          <h2 id="footer-elsewhere" className="t-label">
            Elsewhere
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
          </ul>
        </nav>
      </div>

      <div className="page-container">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule py-6">
          <p className="t-meta">
            © {year} {PERSON_NAME}
          </p>
          {/* Owner-only: the gateway sends /studio to the Blog Writer sign-in. */}
          <a href="/studio" rel="nofollow" className="t-meta link-quiet">
            Studio
          </a>
        </div>
      </div>
    </footer>
  );
}
