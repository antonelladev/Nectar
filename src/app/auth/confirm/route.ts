import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safeNext";

/**
 * Landing point for the "confirm your email" link. Supabase (PKCE) sends ?code=…;
 * exchanging it creates the session cookie, then the customer goes back to where they were
 * (?next=, same-site paths only), or to their account.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const db = await serverClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url));
  }
  return NextResponse.redirect(new URL("/cuenta/entrar?confirm=expired", request.url));
}
