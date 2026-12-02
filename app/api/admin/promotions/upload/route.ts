import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/require-admin";
import { writeFile, mkdir, appendFile, rename, readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100MB max for promotional video
const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-matroska",
  "video/x-msvideo",
  "video/avi",
  "video/3gpp",
  "video/x-m4v",
  "video/ogg",
  "video/mp2t",
  "video/x-flv",
  "application/octet-stream",
]);

const allowedExtensionsRegex = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|wmv|ogv|flv|ts|jpg|jpeg|png|webp|avif)$/i;

async function uploadToAppwriteStorage(filePath: string, fileName: string, mimeType: string): Promise<string | null> {
  const endpoint = process.env.APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
  const projectId = process.env.APPWRITE_PROJECT_ID || "66fa8216001614a2f7cd";
  const apiKey = process.env.APPWRITE_API_KEY || "";
  const bucketId = process.env.APPWRITE_BUCKET_ID || "68de2cd2000edc9d02c9";

  try {
    const fileBuffer = await readFile(filePath);
    const blob = new Blob([fileBuffer], { type: mimeType });

    const appwriteFormData = new FormData();
    const fileId = `promo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    appwriteFormData.append("fileId", fileId);
    appwriteFormData.append("file", blob, fileName);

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
      const appwriteId = data.$id || fileId;
      return `${endpoint}/storage/buckets/${bucketId}/files/${appwriteId}/view?project=${projectId}`;
    } else {
      const details = await res.text().catch(() => "");
      console.warn("Appwrite Storage API upload failed, falling back to local URL:", res.status, details.slice(0, 300));
    }
  } catch (err) {
    console.warn("Appwrite Storage upload error, falling back to local URL:", err);
  }
  return null;
}

export async function POST(req: Request) {
  try {
    // Promotion media is published on the homepage: platform admins only.
    const authResult = await requireAdminApi();
    if ("error" in authResult) {
      return authResult.error;
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "promotions");
    await mkdir(uploadDir, { recursive: true });

    // Check for Chunked Upload Headers
    const chunkIndexHeader = req.headers.get("x-chunk-index");
    const totalChunksHeader = req.headers.get("x-total-chunks");
    const uploadIdHeader = req.headers.get("x-upload-id");

    if (chunkIndexHeader !== null && totalChunksHeader !== null && uploadIdHeader) {
      const chunkIndex = parseInt(chunkIndexHeader, 10);
      const totalChunks = parseInt(totalChunksHeader, 10);

      const headerName = req.headers.get("x-file-name");
      const fileName = headerName ? decodeURIComponent(headerName) : "promo_video.mp4";
      const fileType = req.headers.get("x-file-type") || "video/mp4";

      const bytes = await req.arrayBuffer();
      if (bytes.byteLength === 0) {
        return NextResponse.json({ error: "Empty chunk received" }, { status: 400 });
      }

      const tempFileName = `temp_${uploadIdHeader.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const tempPath = path.join(uploadDir, tempFileName);
      const buffer = Buffer.from(bytes);

      if (chunkIndex === 0) {
        await writeFile(tempPath, buffer);
      } else {
        await appendFile(tempPath, buffer);
      }

      if (chunkIndex === totalChunks - 1) {
        let ext = path.extname(fileName).toLowerCase();
        if (!ext) {
          ext = fileType.startsWith("video/") ? ".mp4" : ".png";
        }

        const finalFilename = `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${ext}`;
        const finalPath = path.join(uploadDir, finalFilename);

        await rename(tempPath, finalPath);

        const appwriteUrl = await uploadToAppwriteStorage(finalPath, fileName, fileType);
        const publicUrl = appwriteUrl || `/uploads/promotions/${finalFilename}`;

        return NextResponse.json({
          success: true,
          url: publicUrl,
          filename: finalFilename,
          completed: true,
          storage: appwriteUrl ? "appwrite" : "local",
        });
      }

      return NextResponse.json({
        success: true,
        chunkIndex,
        totalChunks,
        completed: false,
      });
    }

    // Standard Non-Chunked Upload (for images / small files)
    let fileBuffer: Buffer | null = null;
    let fileName = "";
    let fileType = "";

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      try {
        const formData = await req.formData();
        const file = formData.get("file");
        if (file instanceof File) {
          fileName = file.name;
          fileType = file.type;
          const bytes = await file.arrayBuffer();
          fileBuffer = Buffer.from(bytes);
        }
      } catch (formDataErr) {
        console.warn("FormData parsing failed, falling back to arrayBuffer stream:", formDataErr);
      }
    }

    if (!fileBuffer) {
      const headerName = req.headers.get("x-file-name");
      const headerType = req.headers.get("x-file-type");
      fileName = headerName ? decodeURIComponent(headerName) : "promo_file";
      fileType = headerType || req.headers.get("content-type") || "application/octet-stream";

      const bytes = await req.arrayBuffer();
      if (bytes.byteLength > 0) {
        fileBuffer = Buffer.from(bytes);
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      return NextResponse.json({ error: "No file content received." }, { status: 400 });
    }

    if (fileBuffer.length > MAX_VIDEO_BYTES) {
      return NextResponse.json({ error: "File size exceeds 100MB limit" }, { status: 400 });
    }

    const isAllowedMime =
      allowedTypes.has(fileType) ||
      fileType.startsWith("video/") ||
      fileType.startsWith("image/");
    const isAllowedExt = allowedExtensionsRegex.test(fileName);

    if (!isAllowedMime && !isAllowedExt) {
      return NextResponse.json(
        { error: "Invalid file format. Allowed: MP4, WebM, MOV, MKV, AVI, M4V, JPEG, PNG, WebP." },
        { status: 400 }
      );
    }

    let ext = path.extname(fileName).toLowerCase();
    if (!ext) {
      ext = fileType.startsWith("video/") ? ".mp4" : ".png";
    }

    const filename = `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${ext}`;
    const filePath = path.join(uploadDir, filename);

    await writeFile(filePath, fileBuffer);

    const appwriteUrl = await uploadToAppwriteStorage(filePath, fileName, fileType || "image/png");
    const publicUrl = appwriteUrl || `/uploads/promotions/${filename}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
      storage: appwriteUrl ? "appwrite" : "local",
    });
  } catch (error) {
    const errDetail = error instanceof Error ? error.message : String(error);
    console.error("Error uploading promotional file:", error);
    return NextResponse.json({ error: `Upload error: ${errDetail}` }, { status: 500 });
  }
}


