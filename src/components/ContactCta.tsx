import Link from "next/link";
import { FollowLinks } from "./FollowLinks";
import { EMAIL } from "@/lib/profile";

/** The closing call to action: email first, then the ways to follow along. */
export default function ContactCta() {
  return (
    <section id="contact" aria-labelledby="contact-cta-title" data-track-section="Contact" className="page-container section pt-0">
      <div className="border-t border-rule pt-16 sm:pt-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 id="contact-cta-title" className="t-h1 max-w-[16ch]">
              Working on identity or AI security?
            </h2>
            <p className="t-lede mt-5 max-w-[40ch] text-ink-muted">
              Email is the best way to reach me about roles, consulting or speaking.
            </p>
          </div>
          <div className="grid gap-5 lg:col-span-5 lg:justify-items-end">
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <a
                href={`mailto:${EMAIL}`}
                className="btn btn-primary"
                data-track="cta"
                data-track-location="contact-cta"
                data-track-action="email"
              >
                Email me
              </a>
              <Link href="/contact" className="btn btn-secondary">
                All contact options
              </Link>
            </div>
            <p className="t-meta lg:text-right">
              Or write to{" "}
              <a href={`mailto:${EMAIL}`} className="link text-ink">
                {EMAIL}
              </a>
            </p>
            <FollowLinks location="contact-cta" primary={null} className="lg:justify-end" />
          </div>
        </div>
      </div>
    </section>
  );
}
