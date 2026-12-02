import { z } from "zod";

export const PRODUCT_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
const uploadResponseSchema = z.object({ url: z.url() });

/** Browser transport: retain actionable API failures instead of hiding them. */
export async function uploadProductImage(file: File, fetcher: typeof fetch = fetch): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  let response: Response;
  try {
    response = await fetcher("/api/upload", { method: "POST", body });
  } catch {
    throw new Error("Could not connect to the upload service. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401) throw new Error("Your session has expired. Sign in again to upload images.");
  if (!response.ok) {
    throw new Error(typeof data?.error === "string" && data.error.trim() ? data.error : "The upload service could not save your image. Please try again.");
  }
  const parsed = uploadResponseSchema.safeParse(data);
  if (!parsed.success) throw new Error("The upload service did not return an image URL. Please try again.");
  return parsed.data.url;
}
