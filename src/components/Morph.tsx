import { ViewTransition, type ReactNode } from "react";
import { morphName, morphType, type MorphKind } from "@/lib/transitions";

/**
 * One end of a shared-element transition: the element inside (one DOM element) carries the same
 * name on the card and on the page the card opens. It morphs only when the navigation carries
 * this item's type (MorphLink adds it), and never animates otherwise.
 */
export function Morph({
  kind,
  part,
  id,
  children,
}: {
  kind: MorphKind;
  part: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition
      name={morphName(kind, part, id)}
      share={{ [morphType(kind, id)]: `vt-morph vt-morph-${part}`, default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
