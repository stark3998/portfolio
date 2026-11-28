import Link from "next/link";

export interface Crumb {
  name: string;
  /** Omit on the last crumb: the current page. */
  href?: string;
}

/**
 * Visible breadcrumb trail; pages pair it with BreadcrumbList JSON-LD. The last crumb (the current
 * page, whose full title is the H1 right below) is cut to 28 characters.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="t-meta">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.name}-${index}`} className="flex min-w-0 items-center gap-2">
              {item.href && !last ? (
                <Link href={item.href} className="link-quiet underline decoration-rule-strong underline-offset-4">
                  {item.name}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="max-w-[28ch] truncate text-ink">
                  {item.name}
                </span>
              )}
              {!last ? (
                <span aria-hidden="true" className="text-rule-strong">
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
