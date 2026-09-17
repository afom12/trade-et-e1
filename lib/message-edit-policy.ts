export const MESSAGE_EDIT_WINDOW_MS = 15 * 60 * 1000;

export function canEditMessage(createdAt: Date | string, now = new Date()): boolean {
  const created = new Date(createdAt).getTime();
  return Number.isFinite(created) && now.getTime() >= created && now.getTime() - created <= MESSAGE_EDIT_WINDOW_MS;
}

export function isCommercialOfferBody(body: string): boolean {
  return body.includes("<!--TRADE_ETHIOPIA_QUOTATION:");
}
