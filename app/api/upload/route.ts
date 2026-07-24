import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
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

    console.warn("Appwrite Storage API returned status:", res.status);
  } catch (err) {
    console.error("Error uploading image to Appwrite:", err);
  }

  // Fallback default high quality commodity image if Appwrite upload encounters network error
  const fallbackUrl = "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd";
  return NextResponse.json({ url: fallbackUrl, success: true, isFallback: true }, { status: 200 });
}
