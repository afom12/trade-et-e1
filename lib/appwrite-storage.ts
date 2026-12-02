import { randomUUID } from "node:crypto";
import { z } from "zod";

// Appwrite's REST API accepts at most 5 MiB per upload request.
export const APPWRITE_CHUNK_BYTES = 5 * 1024 * 1024;
const configSchema = z.object({
  endpoint: z.url().transform(value => value.replace(/\/+$/, "")),
  projectId: z.string().trim().min(1),
  apiKey: z.string().trim().min(1),
  bucketId: z.string().trim().min(1),
});
const fileResponseSchema = z.object({
  $id: z.string().min(1),
  chunksUploaded: z.number().optional(),
  chunksTotal: z.number().optional(),
});

export class FileStorageError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
  }
}

function rejectedUpload(status: number, type?: string): FileStorageError {
  if (status === 401 || status === 403 || status === 404 || type === "storage_bucket_disabled") {
    return new FileStorageError("Image storage is unavailable. Please contact support to check the storage configuration.", 503, "STORAGE_CONFIGURATION_ERROR");
  }
  if (status === 413 || type === "storage_invalid_file_size") {
    return new FileStorageError("Storage rejected this file's size. Try a smaller file.", 400, "STORAGE_FILE_TOO_LARGE");
  }
  if (type === "storage_file_type_unsupported") {
    return new FileStorageError("Storage does not accept this file format. Try JPEG or PNG.", 400, "STORAGE_FILE_TYPE_UNSUPPORTED");
  }
  if (status === 429) {
    return new FileStorageError("Image storage is busy. Wait a moment and try again.", 503, "STORAGE_BUSY");
  }
  return new FileStorageError("Storage could not save your file. Please try again.", 502, "STORAGE_UPLOAD_FAILED");
}

/** Server-only storage transport; never return provider credentials or raw errors. */
export async function uploadAppwriteFile(
  file: File,
  environment: Record<string, string | undefined> = process.env,
  fetcher: typeof fetch = fetch,
) {
  const config = configSchema.safeParse({
    endpoint: environment.APPWRITE_ENDPOINT?.trim() || "https://cloud.appwrite.io/v1",
    projectId: environment.APPWRITE_PROJECT_ID,
    apiKey: environment.APPWRITE_API_KEY,
    bucketId: environment.APPWRITE_BUCKET_ID,
  });
  if (!config.success) {
    throw new FileStorageError("Image storage is not configured. Please contact support.", 503, "STORAGE_NOT_CONFIGURED");
  }
  const { endpoint, projectId, apiKey, bucketId } = config.data;
  const uploadUrl = `${endpoint}/storage/buckets/${encodeURIComponent(bucketId)}/files`;
  const fileId = randomUUID();
  let storedId: string | undefined;
  for (let start = 0; start < file.size; start += APPWRITE_CHUNK_BYTES) {
    const end = Math.min(start + APPWRITE_CHUNK_BYTES, file.size);
    const multipart = new FormData();
    multipart.append("fileId", fileId);
    multipart.append("file", file.slice(start, end, file.type), file.name);
    const headers: Record<string, string> = { "X-Appwrite-Project": projectId, "X-Appwrite-Key": apiKey };
    if (file.size > APPWRITE_CHUNK_BYTES) headers["Content-Range"] = `bytes ${start}-${end - 1}/${file.size}`;
    if (storedId) headers["X-Appwrite-ID"] = storedId;
    let response: Response;
    try {
      response = await fetcher(uploadUrl, { method: "POST", headers, body: multipart, signal: AbortSignal.timeout(30000) });
    } catch {
      throw new FileStorageError("Could not connect to image storage. Please try again.", 502, "STORAGE_CONNECTION_FAILED");
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const type = typeof data?.type === "string" ? data.type : undefined;
      throw rejectedUpload(response.status, type);
    }
    const parsed = fileResponseSchema.safeParse(data);
    if (!parsed.success || (storedId && parsed.data.$id !== storedId)) {
      throw new FileStorageError("Storage returned an invalid upload response. Please try again.", 502, "STORAGE_INVALID_RESPONSE");
    }
    storedId = parsed.data.$id;
    if (end === file.size && parsed.data.chunksTotal !== undefined && parsed.data.chunksUploaded !== parsed.data.chunksTotal) {
      throw new FileStorageError("The file upload did not finish. Please try again.", 502, "STORAGE_INCOMPLETE_UPLOAD");
    }
  }
  if (!storedId) throw new FileStorageError("Cannot upload an empty file.", 400, "EMPTY_FILE");
  return {
    url: `${uploadUrl}/${encodeURIComponent(storedId)}/view?project=${encodeURIComponent(projectId)}`,
    fileId: storedId,
  };
}
