import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProfile } from "@/lib/scholarships";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ session: null, profile: null }, { headers: { "Cache-Control": "no-store" } });
  const profile = session.role === "student" ? await getProfile(session.userId) : null;
  return NextResponse.json({ session, profile }, { headers: { "Cache-Control": "no-store" } });
}
