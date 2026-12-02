const TRANSIENT_DATABASE_CODES = new Set([
  "P1001",
  "P1017",
  "EAI_AGAIN",
  "ECONNRESET",
  "ETIMEDOUT",
  "57P01",
]);

/** Detects connection failures that are safe to present as retryable. */
export function isTransientDatabaseError(error: unknown): boolean {
  let current: unknown = error;
  const visited = new Set<unknown>();

  while (current && typeof current === "object" && !visited.has(current)) {
    visited.add(current);
    const candidate = current as { code?: unknown; message?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && TRANSIENT_DATABASE_CODES.has(candidate.code)) {
      return true;
    }
    if (
      typeof candidate.message === "string" &&
      /can't reach database|server has closed the connection|connection terminated|authentication timed out|getaddrinfo EAI_AGAIN|socket disconnected|before secure TLS connection|network socket/i.test(
        candidate.message,
      )
    ) {
      return true;
    }
    current = candidate.cause;
  }

  return false;
}

export async function retryOnce<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch {
    // Neon may briefly close a pooled connection while waking or changing hosts.
    await new Promise((resolve) => setTimeout(resolve, 250));
    return operation();
  }
}
