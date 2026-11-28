/**
 * Marks a link that leaves the site in a new tab: a small out-arrow for sighted
 * visitors and the same information for screen readers.
 */
export function ExternalMark({ label = "opens in a new tab" }: { label?: string }) {
  return (
    <>
      <svg
        className="external-mark"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M4.5 2.5h5v5M9.25 2.75 2.5 9.5" />
      </svg>
      <span className="sr-only"> ({label})</span>
    </>
  );
}
