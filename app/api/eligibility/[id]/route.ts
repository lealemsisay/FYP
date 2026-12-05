import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProfile, getRequirementsForScholarships, getScholarshipDetails } from "@/lib/scholarships";
import { evaluateEligibility } from "@/lib/eligibility";
import { jsonError } from "@/lib/api";
import { isUuid } from "@/lib/uuid";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to check your eligibility.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid scholarship ID.", 400);
  try {
    const scholarship = await getScholarshipDetails(id);
    if (!scholarship) return jsonError("Scholarship not found.", 404);
    const [profile, requirements] = await Promise.all([
      getProfile(session.userId),
      getRequirementsForScholarships([id]),
    ]);
    const summary = evaluateEligibility(profile, requirements.get(id) ?? scholarship.requirements);
    return NextResponse.json({ eligibility: summary, scholarshipId: id });
  } catch (error) {
    console.error("eligibility check failed", error);
    return jsonError("Could not evaluate eligibility right now.", 500);
  }
}
