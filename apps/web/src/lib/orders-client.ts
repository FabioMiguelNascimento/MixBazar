const BASE = process.env["NEXT_PUBLIC_API_URL"] ?? "/api/v1";

type ApiResponse<T> = { success: true; data: T } | { success: false };

export type OrderSummary = {
  id: string;
  customerId: string;
  status: "REQUESTED" | "IN_SERVICE" | "CONFIRMED" | "PREPARING" | "COMPLETED" | "CANCELLED";
  customerName: string;
  customerEmail: string;
  subtotal: number;
  total: number;
  createdAt: string;
};

async function request<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload || !payload.success) {
    throw new Error("ORDER_REQUEST_FAILED");
  }
  return payload.data;
}

export function createOrder(cartId: string) {
  return request<{ id: string }>("/orders", {
    method: "POST",
    body: JSON.stringify({ cartId }),
  });
}

export function getWhatsAppHandoff(orderId: string) {
  return request<{ orderId: string; message: string; whatsappUrl: string }>(
    `/orders/${orderId}/whatsapp`
  );
}

export function listMyOrders() {
  return request<OrderSummary[]>("/orders/mine");
}

export function listAdminOrders(params: { status?: string; customerId?: string } = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.customerId) query.set("customerId", params.customerId);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<OrderSummary[]>(`/orders/admin${suffix}`);
}

export function updateOrderStatus(orderId: string, status: OrderSummary["status"], note?: string) {
  return request(`/orders/${orderId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, note }),
  });
}
