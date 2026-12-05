import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  const safeMessage = process.env.NODE_ENV === "production" && status >= 500 ? "Something went wrong. Please try again." : message;
  return NextResponse.json({ error: safeMessage, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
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
