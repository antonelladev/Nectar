"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";

export type NavItem = { href: string; label: string; min: "staff" | "manager" | "owner" };

export function AdminNav({ items, user, signOut }: { items: NavItem[]; user: { name: string; role: string }; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between bg-forest px-5 text-cream lg:hidden">
        <Link href="/admin" className="text-2xl"><Logo /></Link>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="admin-nav" className="rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest ring-1 ring-cream/30">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <aside id="admin-nav" className={`${open ? "block" : "hidden"} fixed inset-x-0 top-16 z-30 bg-forest text-cream lg:sticky lg:top-0 lg:block lg:h-[100svh] lg:w-64 lg:shrink-0`}>
        <div className="flex h-full flex-col p-5">
          <Link href="/admin" className="mb-8 hidden text-3xl lg:block"><Logo /></Link>
          <nav aria-label="Dashboard" className="flex-1">
            <ul className="space-y-1">
              {items.map((i) => (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(i.href) ? "page" : undefined}
                    className={`block rounded-xl px-4 py-2.5 text-sm font-semibold transition ${isActive(i.href) ? "bg-cream text-forest" : "text-cream/75 hover:bg-cream/10 hover:text-cream"}`}
                  >
                    {i.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 border-t border-cream/10 pt-5">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs capitalize text-cream/55">{user.role}</p>
            <div className="mt-3 flex gap-2">
              <Link href="/" target="_blank" className="rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-cream/25 hover:ring-cream/60">View site ↗</Link>
              <form action={signOut}><button type="submit" className="rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-cream/25 hover:ring-cream/60">Sign out</button></form>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
