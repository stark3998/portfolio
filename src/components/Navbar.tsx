"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RESUME_PATH } from "@/lib/profile";
import { IGNITE_PATH } from "@/lib/topics";
import { ExternalMark } from "./ExternalMark";

const NAV_LINKS = [
  { href: "/work", label: "Projects" },
  { href: "/blog", label: "Writing", also: ["/topics"] },
  { href: IGNITE_PATH, label: "Ignite 2026" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

function isCurrent(pathname: string, link: (typeof NAV_LINKS)[number]): boolean {
  const prefixes = [link.href, ...("also" in link ? link.also : [])];
  return prefixes.some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

/**
 * Site header. Server-rendered links; the only client state is the small-screen
 * menu (open/closed), which closes on navigation, on resize to the desktop
 * layout, on Escape (focus goes back to the menu button) and when keyboard focus
 * leaves the header (the open menu would otherwise cover what is focused).
 */
export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const header = headerRef.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next && !header?.contains(next)) setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onChange = () => desktop.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    header?.addEventListener("focusout", onFocusOut);
    desktop.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("keydown", onKey);
      header?.removeEventListener("focusout", onFocusOut);
      desktop.removeEventListener("change", onChange);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    // Named for view transitions: the header stays put while the page under it changes (globals.css).
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-rule bg-paper/95 supports-[backdrop-filter]:bg-paper/92 supports-[backdrop-filter]:backdrop-blur-md"
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="page-container flex h-16 items-center justify-between gap-6">
        <Link
          href="/"
          onClick={close}
          className="font-display text-[1.0625rem] font-bold tracking-[-0.025em] text-ink"
          aria-current={pathname === "/" ? "page" : undefined}
        >
          Jatin Madan
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const current = isCurrent(pathname, link);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`t-ui rounded-full px-3 py-2 font-medium transition-colors hover:text-ink ${
                      current
                        ? "bg-mist text-ink underline decoration-seal decoration-2 underline-offset-[0.45em]"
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
                className="btn btn-secondary btn-sm"
                data-track="cta"
                data-track-location="header"
                data-track-action="resume"
              >
                Résumé (PDF)
                <ExternalMark />
              </a>
            </li>
          </ul>
        </nav>

        <button
          ref={buttonRef}
          type="button"
          className="t-ui -mr-2 inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-ink lg:hidden"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true" className="relative block h-3 w-4">
            <span
              className={`absolute left-0 h-px w-4 bg-current transition-[top,transform] ${open ? "top-1.5 rotate-45" : "top-0.5"}`}
            />
            <span
              className={`absolute left-0 h-px w-4 bg-current transition-[top,transform] ${open ? "top-1.5 -rotate-45" : "top-2.5"}`}
            />
          </span>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <nav
        id={menuId}
        aria-label="Primary"
        hidden={!open}
        className="menu-panel border-t border-rule bg-paper shadow-[0_24px_40px_-24px_rgb(19_35_59/0.28)] lg:hidden"
      >
        <ul className="page-container ruled-list py-2">
          {NAV_LINKS.map((link) => {
            const current = isCurrent(pathname, link);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-12 items-center text-lg font-medium ${
                    current ? "text-seal underline decoration-2 underline-offset-[0.3em]" : "text-ink"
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
              className="flex min-h-12 items-center text-lg font-medium text-ink"
              data-track="cta"
              data-track-location="menu"
              data-track-action="resume"
            >
              Résumé (PDF)
              <ExternalMark />
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
