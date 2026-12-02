/**
 * WhatsApp chat with the TradeEthiopia trade desk about one specific product.
 *
 * The number is TradeEthiopia's own public sourcing desk (the same one the
 * platform's floating WhatsApp button and packages page use), not a supplier's
 * private number — supplier contact details stay behind the contact policy.
 * The desk receives the product name and link, so the chat starts with context
 * instead of the old generic "I have an inquiry" message.
 */
export const TRADE_DESK_WHATSAPP = "251904944444";
export const TRADE_DESK_WHATSAPP_DISPLAY = "+251 904 944 444";

export function tradeDeskWhatsAppMessage(title: string, productUrl: string): string {
  return [
    "Hello TradeEthiopia Trade Desk,",
    "I'm interested in this product on Africa Trade:",
    `• ${title}`,
    productUrl,
    "Please share the price, minimum order and availability.",
  ].join("\n");
}

/** `productUrl` should be absolute when known (the chat is read outside the site). */
export function tradeDeskWhatsAppUrl(title: string, productUrl: string): string {
  return `https://wa.me/${TRADE_DESK_WHATSAPP}?text=${encodeURIComponent(tradeDeskWhatsAppMessage(title, productUrl))}`;
}
