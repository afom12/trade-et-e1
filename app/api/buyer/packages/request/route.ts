import { NextResponse } from "next/server";

/** Buyer monetization is retired; retained as a clear response for old clients. */
export async function POST() {
  return NextResponse.json(
    {
      error: "Buyer packages have been retired. Buyer features are available free of charge.",
    },
    { status: 410 },
  );
}
