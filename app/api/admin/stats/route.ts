import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAdminStats } from "@/lib/scholarships";
import { jsonError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);
  const stats = await getAdminStats();
  return NextResponse.json({ stats });
}
