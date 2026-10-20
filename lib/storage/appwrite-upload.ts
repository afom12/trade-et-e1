/**
 * Server-side upload to the Appwrite storage bucket used for product images
 * and company documents. Callers validate size and type before calling this.
 */

export class AppwriteUploadError extends Error {}

export async function uploadFileToAppwrite(file: File, idPrefix = "img"): Promise<{ url: string; fileId: string }> {
  const endpoint = process.env.APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
  const projectId = process.env.APPWRITE_PROJECT_ID || "66fa8216001614a2f7cd";
  const apiKey = process.env.APPWRITE_API_KEY || "";
  const bucketId = process.env.APPWRITE_BUCKET_ID || "68de2cd2000edc9d02c9";

  // Prepare FormData for Appwrite Storage API
  const appwriteFormData = new FormData();
  const fileId = `${idPrefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  appwriteFormData.append("fileId", fileId);
  appwriteFormData.append("file", file);

  const res = await fetch(`${endpoint}/storage/buckets/${bucketId}/files`, {
    method: "POST",
    headers: {
      "X-Appwrite-Project": projectId,
      "X-Appwrite-Key": apiKey,
    },
    body: appwriteFormData,
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    console.error("Appwrite Storage API upload failed:", res.status, details.slice(0, 500));
    throw new AppwriteUploadError("File storage rejected the upload.");
  }

  const data = await res.json();
  const storedId: string = data.$id || fileId;
  return {
    url: `${endpoint}/storage/buckets/${bucketId}/files/${storedId}/view?project=${projectId}`,
    fileId: storedId,
  };
}
