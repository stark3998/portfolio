/**
 * Names for shared-element page transitions (React <ViewTransition>, src/components/Morph.tsx).
 *
 * A card and the page it opens give the same element the same name: a post's title and image, a
 * work screenshot and name. The link that opens it (MorphLink) tags the navigation with the
 * item's transition type, and only the pair with that type morphs, so cards that happen to be on
 * both pages stay put.
 */
export type MorphKind = "post" | "work";

/** view-transition-name and transition types must be CSS identifiers. */
function ident(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/gu, "-");
}

/** The transition type a link to this item adds: post-<slug>, work-<id>. */
export function morphType(kind: MorphKind, id: string): string {
  return `${kind}-${ident(id)}`;
}

/** The view-transition-name of one part of an item: post-title-<slug>, work-shot-<id>. */
export function morphName(kind: MorphKind, part: string, id: string): string {
  return `${kind}-${ident(part)}-${ident(id)}`;
}
