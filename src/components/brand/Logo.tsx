import type { SVGProps } from "react";

/** The NECTAR Drop: a nectar drop with a crescent highlight cut out of it. */
export function Drop(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 80" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2ZM23.5 43C18.2 49.6 17.4 59.3 22.6 66.4C24 68.3 25.7 69.8 27.6 71C21.4 63.8 21.1 52.7 26.8 44.6C29.5 40.7 33.4 37.8 37.6 36.2C32.4 36.4 27 38.6 23.5 43Z"
      />
    </svg>
  );
}

export function Logo({ className = "", withDrop = true }: { className?: string; withDrop?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-[0.28em] leading-none ${className}`} aria-label="NECTAR">
      {withDrop && <Drop className="h-[0.92em] w-auto -translate-y-[0.03em]" />}
      <span className="display tracking-[0.04em]" aria-hidden="true">NECTAR</span>
    </span>
  );
}
