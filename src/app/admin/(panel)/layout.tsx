import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { getStaff, hasRole } from "@/lib/admin/auth";
import { signOut } from "../actions-auth";
import { Copyright } from "@/components/site/Copyright";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · NECTAR admin" }, robots: { index: false, follow: false } };

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", min: "staff" },
  { href: "/admin/orders", label: "Orders", min: "staff" },
  { href: "/admin/products", label: "Products", min: "manager" },
  { href: "/admin/categories", label: "Categories", min: "manager" },
  { href: "/admin/options", label: "Customization", min: "manager" },
  { href: "/admin/schedule", label: "Schedule", min: "manager" },
  { href: "/admin/content", label: "Content", min: "manager" },
  { href: "/admin/settings", label: "Settings", min: "owner" },
];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100svh] bg-cream text-ink lg:flex">
      <Suspense fallback={<div className="min-h-[100svh] w-full bg-cream" aria-busy="true" />}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return (
    <>
      <AdminNav items={NAV.filter((n) => hasRole(staff, n.min))} user={{ name: staff.displayName, role: staff.role }} signOut={signOut} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">{children}</main>
        <footer className="border-t border-ink/10 px-5 py-5 text-xs text-ink/45 md:px-10">
          <Copyright />
        </footer>
      </div>
    </>
  );
}
