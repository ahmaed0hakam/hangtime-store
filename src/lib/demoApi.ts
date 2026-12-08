/**
 * Browser-only stand-in for the Express API, used by the static demo build (GitHub Pages).
 * It applies the same order rules as the server (shared/rules.ts) and keeps orders in localStorage,
 * so a visitor can place, track and manage orders, but only in their own browser.
 */
import { ORDER_STATUSES, type CheckoutRequest, type Order, type OrderStatus } from "../../shared/catalog";
import { HttpError, TRANSITIONS, normalizePhone, priceItems, totalsFor, validateCustomer } from "../../shared/rules";
import { ApiError } from "./apiError";

const KEY = "hangtime-demo-orders-v1";

function load(): Order[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Order[];
  } catch {
    return [];
  }
}

function save(orders: Order[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(orders));
  } catch {
    /* storage blocked: the order still shows for this visit */
  }
}

/** Run a rule and turn its HttpError into the ApiError the pages already handle. */
async function run<T>(fn: () => T): Promise<T> {
  await new Promise((r) => setTimeout(r, 250)); // feel like a network call
  try {
    return fn();
  } catch (e) {
    if (e instanceof HttpError) throw new ApiError(e.message, e.status, e.fields);
    throw e;
  }
}

function requireToken(token: string) {
  if (!token.trim()) throw new HttpError(401, "Enter any token to open the demo admin.");
}

export const demoApi = {
  subscribe: (email: string) =>
    run(() => {
      const e = email.trim();
      if (!/^\S+@\S+\.\S+$/.test(e) || e.length > 200) throw new HttpError(400, "Enter an email address like name@example.com.");
      return { ok: true as const };
    }),

  placeOrder: (body: CheckoutRequest) =>
    run(() => {
      const customer = validateCustomer(body?.customer);
      const items = priceItems(body?.items);
      const { subtotalCents, deliveryCents, totalCents } = totalsFor(items);
      const orders = load();
      const now = new Date().toISOString();
      const order: Order = {
        number: `HT-${10001 + orders.length}`,
        status: "pending",
        paymentMethod: "cash_on_delivery",
        paymentStatus: "unpaid",
        customer,
        items,
        subtotal: subtotalCents / 100,
        deliveryFee: deliveryCents / 100,
        total: totalCents / 100,
        createdAt: now,
        updatedAt: now,
      };
      save([...orders, order]);
      return order;
    }),

  getOrder: (number: string, phone: string) =>
    run(() => {
      const order = load().find((o) => o.number === number.trim().toUpperCase());
      if (!order || normalizePhone(order.customer.phone) !== normalizePhone(phone)) {
        throw new HttpError(404, "We couldn't find an order with that number and phone.");
      }
      return order;
    }),

  adminOrders: (token: string, status?: string) =>
    run(() => {
      requireToken(token);
      const all = load().slice().reverse();
      const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
      let cashToCollect = 0;
      let cashCollected = 0;
      for (const o of all) {
        byStatus[o.status] += 1;
        if (o.status === "pending" || o.status === "confirmed" || o.status === "out_for_delivery") cashToCollect += o.total;
        if (o.status === "delivered") cashCollected += o.total;
      }
      return {
        orders: status ? all.filter((o) => o.status === status) : all,
        stats: { byStatus, cashToCollect, cashCollected },
      };
    }),

  adminSetStatus: (token: string, number: string, status: OrderStatus) =>
    run(() => {
      requireToken(token);
      const orders = load();
      const order = orders.find((o) => o.number === number);
      if (!order) throw new HttpError(404, "Order not found.");
      if (!TRANSITIONS[order.status].includes(status)) {
        throw new HttpError(409, `An order that is "${order.status}" can't move to "${status}".`);
      }
      order.status = status;
      if (status === "delivered") order.paymentStatus = "paid";
      order.updatedAt = new Date().toISOString();
      save(orders);
      return order;
    }),
};
