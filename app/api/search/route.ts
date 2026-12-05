import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { searchFiltersSchema } from "@/lib/validation";
import { searchScholarships } from "@/lib/search";
import { jsonError } from "@/lib/api";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("search", request, session?.userId), ...rateLimitConfig("SEARCH", RATE_LIMIT_DEFAULTS.SEARCH) });
  if (limited) return limited;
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

  // Do not let NaN/Infinity/invalid numeric strings propagate into slice(),
  // producing an empty result set or corrupting saved history.
  const rawLimit = url.searchParams.get("limit");
  let limit = 12;
  if (rawLimit !== null) {
    const parsedLimit = Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 48) {
      return jsonError("Invalid limit. Use an integer between 1 and 48.");
    }
    limit = parsedLimit;
  }

  try {
    const response = await searchScholarships({
      userId: session?.role === "student" ? session.userId : null,
      filters: parsed.data,
      limit,
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("search failed", error);
    return jsonError("Search is temporarily unavailable. Please try again.", 500);
  }
}
