"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RESUME_PATH } from "@/lib/profile";

const NAV_LINKS = [
  { href: "/#experience", label: "Experience" },
  { href: "/#projects", label: "Projects" },
  { href: "/frontier-threat-defense", label: "Threat defense" },
  { href: "/ai", label: "AI" },
  { href: "/blog", label: "Writing" },
  { href: "/contact", label: "Contact" },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Site header. Server-rendered links; the only client state is the small-screen
 * menu (open/closed), which closes on navigation, on Escape and on resize to
 * the desktop layout.
 */
export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onChange = () => desktop.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onChange);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-paper/95 supports-[backdrop-filter]:bg-paper/90 supports-[backdrop-filter]:backdrop-blur-sm">
      <div className="page-container flex h-16 items-center justify-between gap-6">
        <Link
          href="/"
          onClick={close}
          className="font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink [font-variation-settings:'wdth'_112]"
          aria-current={pathname === "/" ? "page" : undefined}
        >
          Jatin Madan
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const current = isCurrent(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`t-ui rounded-[var(--radius)] px-3 py-2 transition-colors hover:text-ink ${
                      current
                        ? "text-ink underline decoration-seal decoration-2 underline-offset-[0.55em]"
                        : "text-ink-muted"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li className="ml-3">
              <a
                href={RESUME_PATH}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary min-h-9 px-3.5 py-1.5 text-sm"
                data-track="cta"
                data-track-location="header"
                data-track-action="resume"
              >
                Résumé (PDF)
              </a>
            </li>
          </ul>
        </nav>

        <button
          type="button"
          className="t-ui -mr-2 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] px-3 font-semibold text-ink lg:hidden"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true" className="relative block h-3 w-4">
            <span
              className={`absolute left-0 h-px w-4 bg-current transition-transform ${open ? "top-1.5 rotate-45" : "top-0.5"}`}
            />
            <span
              className={`absolute left-0 h-px w-4 bg-current transition-transform ${open ? "top-1.5 -rotate-45" : "top-2.5"}`}
            />
          </span>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <nav id={menuId} aria-label="Primary" hidden={!open} className="border-t border-rule bg-paper lg:hidden">
        <ul className="page-container ruled-list py-2">
          {NAV_LINKS.map((link) => {
            const current = isCurrent(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-12 items-center font-display text-lg font-medium ${
                    current ? "text-seal" : "text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
          <li>
            <a
              href={RESUME_PATH}
              target="_blank"
              rel="noopener"
              onClick={close}
              className="flex min-h-12 items-center font-display text-lg font-medium text-ink"
              data-track="cta"
              data-track-location="menu"
              data-track-action="resume"
            >
              Résumé (PDF)
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
