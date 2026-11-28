"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, type ComponentProps } from "react";

type MorphLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
  /** The transition type of the item this link opens (src/lib/transitions.ts morphType). */
  morph: string;
};

/**
 * A link that opens an item with a shared-element transition: the navigation runs in a transition
 * tagged with the item's type, so the item's <Morph> pair travels to the new page. Everything
 * else is next/link (prefetching, modifier keys, new tabs); without the View Transitions API the
 * navigation is the same, just not animated.
 */
export function MorphLink({ href, morph, ...props }: MorphLinkProps) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href}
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
