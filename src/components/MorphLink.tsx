"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { addTransitionType, useTransition, type ComponentProps } from "react";

type MorphLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> & {
  href: string;
  /** The transition type of the item this link opens (src/lib/transitions.ts morphType). */
  morph: string;
};

/**
 * A link that opens an item with a shared-element transition: the navigation runs in a transition
 * tagged with the item's type, so the item's <Morph> pair travels to the new page. Everything
 * else is next/link (modifier keys, new tabs); without the View Transitions API the navigation is
 * the same, just not animated.
 *
 * - Prefetched on intent (pointer over it, touch, keyboard focus), not as it scrolls into view: a
 *   list of fifty posts would otherwise ask the server to render each one.
 * - While the next page loads (the transition waits for it), the link is aria-busy and its card
 *   shows a thin progress line (globals.css), so a slow network does not invite a second tap.
 */
export function MorphLink({ href, morph, onMouseEnter, onTouchStart, onFocus, ...props }: MorphLinkProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const prefetch = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      aria-busy={pending || undefined}
      onMouseEnter={(event) => {
        prefetch();
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        prefetch();
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        prefetch();
        onFocus?.(event);
      }}
      onNavigate={(event) => {
        event.preventDefault();
        startTransition(() => {
          addTransitionType(morph);
          router.push(href);
        });
      }}
    />
  );
}
