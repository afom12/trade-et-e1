export interface CartLogistics {
  service_name?: string;
  estimated_delivery_time?: string | number;
  freight?: {
    cent?: number;
  };
}

export interface CartItem {
  cartId: string;
  productId: string;
  skuId: string;
  sku_attr?: string;
  name: string;
  price: string;
  currency: string;
  quantity: number;
  image: string;
  properties: Record<string, string>;
  logistics?: CartLogistics;
  storeName: string;
  addedAt: string;
}

export function parseStoredCart(savedCart: string | null): CartItem[] {
  if (!savedCart) return [];

  try {
    const parsed: unknown = JSON.parse(savedCart);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((item): CartItem[] => {
      if (!item || typeof item !== "object") return [];

      const candidate = item as Partial<CartItem>;
      if (!candidate.cartId || !candidate.productId || !candidate.skuId) return [];

      return [
        {
          cartId: String(candidate.cartId),
          productId: String(candidate.productId),
          skuId: String(candidate.skuId),
          sku_attr: candidate.sku_attr == null ? undefined : String(candidate.sku_attr),
          name: String(candidate.name || "Product"),
          price: String(candidate.price || "0"),
          currency: String(candidate.currency || "USD"),
          quantity: Math.max(1, Number(candidate.quantity) || 1),
          image: String(candidate.image || ""),
          properties:
            candidate.properties && typeof candidate.properties === "object" && !Array.isArray(candidate.properties)
              ? Object.fromEntries(
                  Object.entries(candidate.properties).map(([key, value]) => [key, String(value)])
                )
              : {},
          logistics: candidate.logistics,
          storeName: String(candidate.storeName || "AliExpress"),
          addedAt: String(candidate.addedAt || new Date().toISOString()),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function getCartItemCount(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + item.quantity, 0);
}
