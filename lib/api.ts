import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function firstIssue(error: { issues: Array<{ message: string }> }) {
  return error.issues[0]?.message ?? "Please check the information you entered.";
}

export function safeErrorMessage(error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    if (error instanceof Error) return error.message;
  }
  return "Something went wrong. Please try again.";
}
