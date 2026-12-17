import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";

export type StaffRole = "staff" | "manager" | "owner";
export type Staff = { userId: string; email: string; displayName: string; role: StaffRole };
const RANK: Record<StaffRole, number> = { staff: 1, manager: 2, owner: 3 };

export async function getStaff(): Promise<Staff | null> {
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db.from("staff_members").select("display_name, role, active").eq("user_id", auth.user.id).maybeSingle();
  if (!data?.active) return null;
  return { userId: auth.user.id, email: auth.user.email ?? "", displayName: data.display_name, role: data.role };
}

export function hasRole(staff: Staff | null, min: StaffRole) {
  return !!staff && RANK[staff.role] >= RANK[min];
}

/** For server actions: returns a session client after checking the role (RLS enforces it again in Postgres). */
export async function requireRole(min: StaffRole) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (!hasRole(staff, min)) throw new Error("You don't have permission to do that.");
  return { staff, db: await serverClient() };
}

/** For pages: redirects to the overview when the signed-in staff member lacks the role. */
export async function requirePage(min: StaffRole) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (!hasRole(staff, min)) redirect("/admin");
  return { staff, db: await serverClient() };
}
