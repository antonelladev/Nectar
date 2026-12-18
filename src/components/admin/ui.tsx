import Link from "next/link";

export function PageHeader({ title, eyebrow, actions }: { title: string; eyebrow?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow text-forest-600">{eyebrow}</p>}
        <h1 className="display mt-1 text-5xl md:text-6xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={`rounded-3xl bg-white p-5 ring-1 ring-ink/5 md:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="display text-2xl">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export const inputCls =
  "h-11 w-full rounded-xl bg-cream/60 px-3.5 text-sm ring-1 ring-ink/10 placeholder:text-ink/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest-600";
export const labelCls = "mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink/55";

export function Field({ label, children, hint, className = "" }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/45">{hint}</span>}
    </label>
  );
}

export function Toggle({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream/60 px-3.5 py-2.5 ring-1 ring-ink/10">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-5 w-9 shrink-0 rounded-full bg-ink/20 transition peer-checked:bg-forest-600 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-nectar" />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-900", confirmed: "bg-sky-100 text-sky-900", preparing: "bg-violet-100 text-violet-900",
    ready: "bg-emerald-100 text-emerald-900", delivered: "bg-ink/10 text-ink/70", cancelled: "bg-red-100 text-red-800",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wider ${map[status] ?? "bg-ink/10"}`}>{status}</span>;
}

export function PaymentPill({ status }: { status: string | null | undefined }) {
  const map: Record<string, [string, string]> = {
    awaiting: ["bg-amber-100 text-amber-900", "QR unpaid"],
    reported: ["bg-sky-100 text-sky-900", "QR: check bank"],
    paid: ["bg-emerald-100 text-emerald-900", "QR paid"],
  };
  const m = status ? map[status] : undefined;
  if (!m) return null;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wider ${m[0]}`}>{m[1]}</span>;
}

export function ButtonLink({ href, children, variant = "dark" }: { href: string; children: React.ReactNode; variant?: "dark" | "ghost" }) {
  return (
    <Link href={href} className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.14em] transition ${variant === "dark" ? "bg-forest text-cream hover:bg-forest-600" : "ring-1 ring-ink/15 hover:ring-ink/40"}`}>
      {children}
    </Link>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-cream/60 p-6 text-center text-sm text-ink/55">{children}</p>;
}
