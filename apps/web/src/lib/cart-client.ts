const BASE = process.env["NEXT_PUBLIC_API_URL"] ?? "/api/v1";
const VISITOR_KEY_STORAGE = "mixbazar.visitor-key";
export const CART_UPDATED_EVENT = "mixbazar:cart-updated";

export type CartViewItem = {
  id: string;
  cartId: string;
  productId: string | null;
  basketId: string | null;
  quantity: number;
  selectedOptions: Array<{ variantId: string; optionId: string }>;
  unitPrice: number;
  subtotal: number;
  unavailable?: boolean;
  product?: {
    id: string;
    name: string;
    slug: string;
    category: { name: string };
  };
  basket?: { id: string; name: string; subtotal: number };
};

export type CartView = {
  id: string;
  items: CartViewItem[];
  subtotal: number;
};

export function getVisitorKey() {
  if (typeof window === "undefined") return null;

  const existing = window.localStorage.getItem(VISITOR_KEY_STORAGE);
  if (existing) return existing;

  const created = window.crypto.randomUUID();
  window.localStorage.setItem(VISITOR_KEY_STORAGE, created);
  return created;
}

export async function mergeVisitorCart() {
  const visitorKey = getVisitorKey();
  if (!visitorKey) return null;

  const response = await fetch(`${BASE}/carts/merge`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorKey }),
  });

  if (!response.ok) throw new Error("Cart merge failed");

  const payload = await response.json();
  window.localStorage.removeItem(VISITOR_KEY_STORAGE);
  return payload;
}

async function request<T>(path: string, init?: RequestInit) {
  const visitorKey = getVisitorKey();
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(visitorKey ? { "x-visitor-key": visitorKey } : {}),
      ...init?.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as
    { success: true; data: T } | { success: false };
  if (!response.ok || !payload || !payload.success) {
    throw new Error("CART_REQUEST_FAILED");
  }
  return payload.data;
}

export function getCart() {
  return request<CartView>("/carts", { method: "POST" });
}

export function updateCartItem(cartId: string, itemId: string, quantity: number) {
  return request<CartViewItem>(`/carts/${cartId}/items/${itemId}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
}

export function removeCartItem(cartId: string, itemId: string) {
  return request<{ removed: true }>(`/carts/${cartId}/items/${itemId}`, {
    method: "DELETE",
  });
}

export function addProductToCart(
  cartId: string,
  input: {
    productId: string;
    quantity: number;
    selectedOptions: Array<{ variantId: string; optionId: string }>;
  }
) {
  return request<CartViewItem>(`/carts/${cartId}/items`, {
    method: "POST",
    body: JSON.stringify(input),
  }).then((item) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    }
    return item;
  });
}
