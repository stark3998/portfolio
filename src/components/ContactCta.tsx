import Link from "next/link";
import { ExternalMark } from "./ExternalMark";
import { EMAIL, socialProfile } from "@/lib/profile";

/** Closing call to action on the home page. */
export default function ContactCta() {
  const linkedin = socialProfile("linkedin");

  return (
    <section id="contact" aria-labelledby="contact-cta-title" data-track-section="Contact" className="scroll-mt-16">
      <div className="page-container">
        <div className="section pt-4">
          <div className="surface grid gap-8 p-7 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:p-14">
            <div>
              <h2 id="contact-cta-title" className="t-h2 max-w-[18ch]">
                Working on identity or AI security?
              </h2>
              <p className="t-lede mt-5 max-w-[40ch] text-ink-muted">
                Get in touch for professional inquiries, consulting opportunities, or speaking engagements.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`mailto:${EMAIL}`}
                className="btn btn-primary"
                data-track="cta"
                data-track-location="contact-cta"
                data-track-action="email"
              >
                Email Jatin
              </a>
              <a
                href={linkedin.href}
                target="_blank"
                rel="me noopener noreferrer"
                className="btn btn-secondary"
                data-track="social"
                data-track-platform="linkedin"
                data-track-location="contact-cta"
              >
                Connect on LinkedIn
                <ExternalMark />
              </a>
              <Link href="/contact" className="t-ui link inline-flex min-h-11 items-center px-1 font-semibold">
                All contact options
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
