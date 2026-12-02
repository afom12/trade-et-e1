import { createHash } from "node:crypto";
import prisma from "@/lib/prisma";

type RateLimitOptions = {
  namespace: string;
  identity: string;
  limit: number;
  windowMs: number;
  now?: Date;
};

export function getRequestIdentity(request: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address =
    forwarded ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown";
  return `ip:${address}`;
}

export function rateLimitWindowStart(now: Date, windowMs: number): Date {
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

export async function consumeApiRateLimit({
  namespace,
  identity,
  limit,
  windowMs,
  now = new Date(),
}: RateLimitOptions): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const windowStart = rateLimitWindowStart(now, windowMs);
  const expiresAt = new Date(windowStart.getTime() + windowMs * 2);
  const keyHash = createHash("sha256").update(`${namespace}:${identity}`).digest("hex");

  const bucket = await prisma.apiRateLimitBucket.upsert({
    where: { keyHash_windowStart: { keyHash, windowStart } },
    create: { keyHash, windowStart, expiresAt, count: 1 },
    update: { count: { increment: 1 } },
    select: { count: true },
  });

  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000)
    ),
  };
}
