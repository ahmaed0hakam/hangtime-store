import type { CheckoutRequest, Order, OrderStatus } from "../../shared/catalog";

import { ApiError, IS_DEMO } from "./apiError";
import { demoApi } from "./demoApi";

export { ApiError, IS_DEMO };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  } catch {
    throw new ApiError("Can't reach the store server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status}).`, res.status, data.fields);
  return data as T;
}

const serverApi = {
  subscribe: (email: string) => request<{ ok: true }>("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) }),
  placeOrder: (body: CheckoutRequest) => request<Order>("/api/orders", { method: "POST", body: JSON.stringify(body) }),
  getOrder: (number: string, phone: string) =>
    request<Order>(`/api/orders/${encodeURIComponent(number)}?phone=${encodeURIComponent(phone)}`),
  adminOrders: (token: string, status?: string) =>
    request<{ orders: Order[]; stats: { byStatus: Record<OrderStatus, number>; cashToCollect: number; cashCollected: number } }>(
      `/api/admin/orders${status ? `?status=${status}` : ""}`,
      { headers: { Authorization: `Bearer ${token}` } },
    ),
  adminSetStatus: (token: string, number: string, status: OrderStatus) =>
    request<Order>(`/api/admin/orders/${encodeURIComponent(number)}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    }),
};

/** The static demo build has no server, so it runs the same order rules in the browser. */
export const api: typeof serverApi = IS_DEMO ? demoApi : serverApi;
