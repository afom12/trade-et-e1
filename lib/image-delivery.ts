const APPWRITE_VIEW_PATH = /\/storage\/buckets\/([^/]+)\/files\/([^/]+)\/view$/;

export function getAppwritePreviewUrl(
  source: string | null | undefined,
  width: number,
  quality = 75,
) {
  if (!source) return source ?? "";

  try {
    const url = new URL(source);
    if (!url.hostname.endsWith("cloud.appwrite.io")) return source;
    if (!APPWRITE_VIEW_PATH.test(url.pathname)) return source;

    url.pathname = url.pathname.replace(/\/view$/, "/preview");
    url.searchParams.set("width", String(Math.min(Math.max(Math.round(width), 1), 4000)));
    url.searchParams.set("quality", String(Math.min(Math.max(Math.round(quality), 1), 100)));
    url.searchParams.set("output", "webp");
    return url.toString();
  } catch {
    return source;
  }
}

export function isAppwriteImage(source: string) {
  try {
    return new URL(source).hostname.endsWith("cloud.appwrite.io");
  } catch {
    return false;
  }
}
