import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAuthApi } from "@/lib/require-auth";
import { AppwriteUploadError, uploadFileToAppwrite } from "@/lib/storage/appwrite-upload";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const uploadPurposeSchema = z.enum(["image", "document"]).default("image");
const imageMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const documentMimeTypes = new Set([...imageMimeTypes, "application/pdf"]);

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const purposeResult = uploadPurposeSchema.safeParse(formData.get("purpose") ?? "image");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!purposeResult.success) {
      return NextResponse.json({ error: "Invalid upload purpose." }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Files must be between 1 byte and 10 MB." }, { status: 400 });
    }

    const allowedMimeTypes =
      purposeResult.data === "document" ? documentMimeTypes : imageMimeTypes;
    if (!allowedMimeTypes.has(file.type)) {
      return NextResponse.json(
        {
          error:
            purposeResult.data === "document"
              ? "Documents must be PDF, JPEG, PNG, or WebP."
              : "Images must be JPEG, PNG, or WebP.",
        },
        { status: 400 },
      );
    }

    const stored = await uploadFileToAppwrite(file);
    return NextResponse.json({ url: stored.url, fileId: stored.fileId, success: true }, { status: 200 });
  } catch (err) {
    if (err instanceof AppwriteUploadError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    console.error("Error uploading image to Appwrite:", err);
    return NextResponse.json({ error: "Unable to store the uploaded file." }, { status: 502 });
  }
}
