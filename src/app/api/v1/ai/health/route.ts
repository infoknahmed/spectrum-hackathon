import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    provider: "OpenAI GPT-4o",
    latency: 120,
    status: "ok",
  });
}
