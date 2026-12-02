import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/require-admin";
import { readExchangeRate, saveExchangeRate } from "@/lib/exchange-rate";

const rateSchema = z.object({
  rate: z.coerce.number().finite().positive().max(100_000),
});

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  return NextResponse.json(await readExchangeRate());
}

/** Persists the rate so every server instance prices USD packages the same way. */
export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const parsed = rateSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Exchange rate must be a positive number." },
      { status: 400 }
    );
  }

  return NextResponse.json(await saveExchangeRate(parsed.data.rate, authResult.session.user.id));
}
