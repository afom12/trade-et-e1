import { NextResponse } from "next/server";
import { getGlobalSellerProducts } from "@/lib/global-seller-products";

/** Public: approved seller posts of companies with a live Global Market package. */
export async function GET() {
  try {
    const products = await getGlobalSellerProducts();
    return NextResponse.json(
      { products },
      // Not cached by CDNs: new posts must show at once (the data is cached server-side).
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load Global Market seller products:", error);
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}
