import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/require-admin";
import { getExchangeRate, setExchangeRate } from "@/lib/currency-formatting";

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  return NextResponse.json({ rate: getExchangeRate() });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const body = await request.json().catch(() => ({}));
  const rate = parseFloat(body.rate);

  if (isNaN(rate) || rate <= 0) {
    return NextResponse.json(
      { error: "Exchange rate must be a positive number." },
      { status: 400 }
    );
  }

  const updatedRate = setExchangeRate(rate);
  return NextResponse.json({ rate: updatedRate });
}
