import assert from "node:assert/strict";
import { test } from "node:test";
import { APPWRITE_CHUNK_BYTES, FileStorageError, uploadAppwriteFile } from "../lib/appwrite-storage";
import { uploadProductImage } from "../lib/product-image-upload";

const environment = { APPWRITE_ENDPOINT: "https://storage.example/v1/", APPWRITE_PROJECT_ID: "project", APPWRITE_BUCKET_ID: "bucket", APPWRITE_API_KEY: "test-key" };

test("uploads an image and returns its normalized view URL", async () => {
  const fetcher = (async (url, options) => {
    assert.equal(url, "https://storage.example/v1/storage/buckets/bucket/files");
    assert.equal(new Headers(options?.headers).get("content-range"), null);
    const body = options?.body as FormData;
    assert.equal((body.get("file") as File).name, "product.png");
    return Response.json({ $id: "image", chunksUploaded: 1, chunksTotal: 1 }, { status: 201 });
  }) as typeof fetch;
  const result = await uploadAppwriteFile(new File(["image"], "product.png", { type: "image/png" }), environment, fetcher);
  assert.equal(result.url, "https://storage.example/v1/storage/buckets/bucket/files/image/view?project=project");
});

test("splits 10 MiB into ordered chunks with consistent IDs and byte ranges", async () => {
  const ranges: string[] = [];
  let originalId: FormDataEntryValue | null = null;
  const fetcher = (async (_url, options) => {
    const headers = new Headers(options?.headers);
    const body = options?.body as FormData;
    if (ranges.length === 0) originalId = body.get("fileId");
    assert.equal(body.get("fileId"), originalId);
    assert.equal(headers.get("x-appwrite-id"), ranges.length ? "stored-image" : null);
    assert.equal((body.get("file") as File).size, APPWRITE_CHUNK_BYTES);
    ranges.push(headers.get("content-range")!);
    return Response.json({ $id: "stored-image", chunksUploaded: ranges.length, chunksTotal: 2 }, { status: 201 });
  }) as typeof fetch;
  await uploadAppwriteFile(new File([new Uint8Array(APPWRITE_CHUNK_BYTES * 2)], "large.png", { type: "image/png" }), environment, fetcher);
  assert.deepEqual(ranges, ["bytes 0-5242879/10485760", "bytes 5242880-10485759/10485760"]);
});

test("stops on a failed chunk and does not report an incomplete upload as success", async () => {
  let calls = 0;
  const fetcher = (async () => {
    calls++;
    return calls === 1 ? Response.json({ $id: "partial", chunksUploaded: 1, chunksTotal: 2 }) : Response.json({ type: "general_unknown", message: "private provider detail" }, { status: 500 });
  }) as typeof fetch;
  await assert.rejects(uploadAppwriteFile(new File([new Uint8Array(APPWRITE_CHUNK_BYTES + 1)], "large.png"), environment, fetcher), (error: unknown) => error instanceof FileStorageError && error.code === "STORAGE_UPLOAD_FAILED" && !error.message.includes("private"));
  assert.equal(calls, 2);
  await assert.rejects(uploadAppwriteFile(new File(["a"], "small.png"), environment, (async () => Response.json({ $id: "partial", chunksUploaded: 1, chunksTotal: 2 })) as typeof fetch), /did not finish/);
});

test("fails missing configuration before network access and hides provider credentials", async () => {
  let calls = 0;
  await assert.rejects(uploadAppwriteFile(new File(["a"], "small.png"), {}, (async () => { calls++; throw new Error("unused"); }) as typeof fetch), /not configured/);
  assert.equal(calls, 0);
  await assert.rejects(uploadAppwriteFile(new File(["a"], "small.png"), environment, (async () => Response.json({ message: "test-key" }, { status: 401 })) as typeof fetch), (error: unknown) => error instanceof FileStorageError && error.status === 503 && !error.message.includes("test-key"));
});

test("browser upload reports API errors and session expiry instead of a generic toast", async () => {
  const file = new File(["image"], "product.png");
  await assert.rejects(uploadProductImage(file, (async () => Response.json({ error: "Storage does not accept this file format." }, { status: 400 })) as typeof fetch), /does not accept/);
  await assert.rejects(uploadProductImage(file, (async () => new Response("Sign in", { status: 401 })) as typeof fetch), /Sign in again/);
  await assert.rejects(uploadProductImage(file, (async () => new Response("upstream error", { status: 502 })) as typeof fetch), /could not save/);
  await assert.rejects(uploadProductImage(file, (async () => Response.json({ success: true })) as typeof fetch), /did not return/);
  assert.equal(await uploadProductImage(file, (async () => Response.json({ url: "https://storage.example/image.png" })) as typeof fetch), "https://storage.example/image.png");
});
