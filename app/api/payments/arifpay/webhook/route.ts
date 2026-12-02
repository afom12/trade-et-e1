import { NextResponse } from "next/server";
import { processArifpayWebhook } from "@/lib/payments/arifpay/webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const result = await processArifpayWebhook(rawBody, req.headers);
  return new NextResponse(result.body, { status: result.status });
}
