export const MESSAGE_COUNT_UPDATED_EVENT = "tradeethiopia:message-count-updated";

export function normalizeUnreadMessageCount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(999, Math.floor(parsed));
}

export function formatUnreadMessageCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}
