import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAuthApi } from "@/lib/require-auth";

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

    const endpoint = process.env.APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
    const projectId = process.env.APPWRITE_PROJECT_ID || "66fa8216001614a2f7cd";
    const apiKey = process.env.APPWRITE_API_KEY || "";
    const bucketId = process.env.APPWRITE_BUCKET_ID || "68de2cd2000edc9d02c9";

    // Prepare FormData for Appwrite Storage API
    const appwriteFormData = new FormData();
    const fileId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    appwriteFormData.append("fileId", fileId);
    appwriteFormData.append("file", file);

    const uploadUrl = `${endpoint}/storage/buckets/${bucketId}/files`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "X-Appwrite-Project": projectId,
        "X-Appwrite-Key": apiKey,
      },
      body: appwriteFormData,
    });

    if (res.ok) {
      const data = await res.json();
      const appwriteImageId = data.$id || fileId;
      const publicViewUrl = `${endpoint}/storage/buckets/${bucketId}/files/${appwriteImageId}/view?project=${projectId}`;
      return NextResponse.json({ url: publicViewUrl, fileId: appwriteImageId, success: true }, { status: 200 });
    }

    const details = await res.text().catch(() => "");
    console.error("Appwrite Storage API upload failed:", res.status, details.slice(0, 500));
    return NextResponse.json({ error: "File storage rejected the upload." }, { status: 502 });
  } catch (err) {
    console.error("Error uploading image to Appwrite:", err);
    return NextResponse.json({ error: "Unable to store the uploaded file." }, { status: 502 });
  }
}
