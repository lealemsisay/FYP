import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { searchFiltersSchema } from "@/lib/validation";
import { searchScholarships } from "@/lib/search";
import { jsonError } from "@/lib/api";

export async function GET(request: Request) {
  const session = await getSession();
  const url = new URL(request.url);
  const parsed = searchFiltersSchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    level: url.searchParams.get("level") ?? "",
    destination: url.searchParams.get("destination") ?? "",
    field: url.searchParams.get("field") ?? "",
    deadline: url.searchParams.get("deadline") ?? "",
    funding: url.searchParams.get("funding") ?? "",
  });
  if (!parsed.success) return jsonError("Invalid search filters.");
  try {
    const response = await searchScholarships({
      userId: session?.role === "student" ? session.userId : null,
      filters: parsed.data,
      limit: Math.min(Number(url.searchParams.get("limit") ?? 12), 48),
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("search failed", error);
    return jsonError("Search is temporarily unavailable. Please try again.", 500);
  }
}
