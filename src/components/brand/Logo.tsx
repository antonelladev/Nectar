import type { SVGProps } from "react";

/**
 * NECTAR mark: a liquid drop whose lower half holds a pool of light, cut by a single
 * rising wave. One continuous shape, so it reads at favicon size and on a cup.
 */
export function Drop(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 80" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2Z
           M12.5 50.5C17 47.6 21 47.6 25 50.5C29 53.4 33 53.4 38 50.5C43 47.6 47.5 47.6 51.5 50.5C50.4 58.5 42.4 66.5 32 66.5C21.6 66.5 13.6 58.5 12.5 50.5Z"
      />
    </svg>
  );
}

/** Compact monogram for favicon, avatars and packaging: the drop inside a ring. */
export function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="currentColor" />
      <g transform="translate(20 10) scale(0.375)" fill="var(--logo-knockout, #F7F4E9)">
        <path fillRule="evenodd" d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2Z M12.5 50.5C17 47.6 21 47.6 25 50.5C29 53.4 33 53.4 38 50.5C43 47.6 47.5 47.6 51.5 50.5C50.4 58.5 42.4 66.5 32 66.5C21.6 66.5 13.6 58.5 12.5 50.5Z" />
      </g>
    </svg>
  );
}

type Variant = "horizontal" | "compact" | "mono";

/**
 * Logo system:
 * - horizontal: mark + wordmark (navigation, footer, packaging)
 * - compact: mark alone (small headers, mobile)
 * - mono: single colour, inherits currentColor (print, cups, one-colour stamps)
 */
export function Logo({ className = "", variant = "horizontal" }: { className?: string; variant?: Variant }) {
  if (variant === "compact") {
    return (
      <span className={`inline-flex leading-none ${className}`} aria-label="NECTAR">
        <Drop className="h-[1em] w-auto" />
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-[0.3em] leading-none ${className}`} aria-label="NECTAR">
      <Drop className="h-[0.95em] w-auto -translate-y-[0.02em]" />
      <span className="display tracking-[0.05em]" aria-hidden="true">NECTAR</span>
    </span>
  );
}
