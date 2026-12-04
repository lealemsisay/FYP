import { NextResponse } from "next/server";
import { aiHealth } from "@/lib/ai";

export async function GET() {
  const health = await aiHealth();
  return NextResponse.json(health, { status: health.available ? 200 : 503 });
}
