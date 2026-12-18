import type { SVGProps } from "react";

/**
 * NECTAR mark: a liquid drop with one crescent highlight cut out of it.
 */
export function Drop(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 80" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2Z
           M23.5 43C18.2 49.6 17.4 59.3 22.6 66.4C24 68.3 25.7 69.8 27.6 71C21.4 63.8 21.1 52.7 26.8 44.6C29.5 40.7 33.4 37.8 37.6 36.2C32.4 36.4 27 38.6 23.5 43Z"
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
        <path fillRule="evenodd" d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2Z M23.5 43C18.2 49.6 17.4 59.3 22.6 66.4C24 68.3 25.7 69.8 27.6 71C21.4 63.8 21.1 52.7 26.8 44.6C29.5 40.7 33.4 37.8 37.6 36.2C32.4 36.4 27 38.6 23.5 43Z" />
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
