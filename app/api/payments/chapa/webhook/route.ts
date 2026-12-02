import { NextResponse } from "next/server";
import { processChapaWebhook } from "@/lib/payments/chapa/webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const result = await processChapaWebhook(await req.text(), req.headers);
  return new NextResponse(result.body, { status: result.status });
}
