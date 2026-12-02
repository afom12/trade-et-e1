import { NextResponse } from "next/server";
import { getTrialSettings } from "@/lib/seller-trial-settings";

/**
 * The free trial per marketplace (on or off, days, posts) for the Sell journey
 * and onboarding screens. Public and read-only: these are the same numbers the
 * site shows to every visitor.
 */
export async function GET() {
  const settings = await getTrialSettings();
  return NextResponse.json(
    { settings },
    { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
  );
}
