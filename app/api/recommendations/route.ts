import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { recommendForUser } from "@/lib/search";
import { jsonError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  try {
    const response = await recommendForUser(session.userId, 9);
    return NextResponse.json(response);
  } catch (error) {
    console.error("recommendation failed", error);
    return jsonError("Recommendations are temporarily unavailable.", 500);
  }
}
