import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Missing product ID" }, { status: 400 });
    }

    const updated = await prisma.localProduct.update({
      where: { id },
      data: {
        viewCount: {
          increment: 1,
        },
      },
      select: {
        id: true,
        viewCount: true,
      },
    });

    return NextResponse.json({ success: true, viewCount: updated.viewCount });
  } catch {
    // If product doesn't exist, ignore gracefully
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
