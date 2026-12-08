import { ORDER_STATUSES, type CheckoutRequest, type Order, type OrderStatus } from "../shared/catalog";
import { HttpError, TRANSITIONS, normalizePhone, priceItems, totalsFor, validateCustomer } from "../shared/rules";
import { db } from "./db";

export { HttpError, normalizePhone };

/* ---------- Mapping ---------- */

interface OrderRow {
  id: number;
  number: string;
  status: OrderStatus;
  payment_status: "unpaid" | "paid";
  customer_name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  postal_code: string | null;
  notes: string | null;
  subtotal_cents: number;
  delivery_cents: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
}

interface ItemRow {
  sku: string;
  name: string;
  size: string;
  qty: number;
  unit_price_cents: number;
  image: string;
}

const selectItems = db.prepare("SELECT sku, name, size, qty, unit_price_cents, image FROM order_items WHERE order_id = ? ORDER BY id");

function toOrder(row: OrderRow): Order {
  const items = (selectItems.all(row.id) as unknown as ItemRow[]).map((i) => ({
    sku: i.sku,
    name: i.name,
    size: i.size,
    qty: i.qty,
    unitPrice: i.unit_price_cents / 100,
    image: i.image,
  }));
  return {
    number: row.number,
    status: row.status,
    paymentMethod: "cash_on_delivery",
    paymentStatus: row.payment_status,
    customer: {
      name: row.customer_name,
      phone: row.phone,
      email: row.email ?? undefined,
      address: row.address,
      city: row.city,
      postalCode: row.postal_code ?? undefined,
      notes: row.notes ?? undefined,
    },
    items,
    subtotal: row.subtotal_cents / 100,
    deliveryFee: row.delivery_cents / 100,
    total: row.total_cents / 100,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* ---------- Commands ---------- */

const insertOrder = db.prepare(`
  INSERT INTO orders (number, customer_name, phone, email, address, city, postal_code, notes,
                      subtotal_cents, delivery_cents, total_cents, created_at, updated_at)
  VALUES ('', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const setNumber = db.prepare("UPDATE orders SET number = ? WHERE id = ?");
const insertItem = db.prepare(`
  INSERT INTO order_items (order_id, sku, name, size, qty, unit_price_cents, image) VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const byNumber = db.prepare("SELECT * FROM orders WHERE number = ?");

export function createOrder(body: CheckoutRequest): Order {
  const customer = validateCustomer(body?.customer);
  const items = priceItems(body?.items);

  const { subtotalCents, deliveryCents, totalCents } = totalsFor(items);

  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    const { lastInsertRowid } = insertOrder.run(
      customer.name,
      customer.phone,
      customer.email ?? null,
      customer.address,
      customer.city,
      customer.postalCode ?? null,
      customer.notes ?? null,
      subtotalCents,
      deliveryCents,
      totalCents,
      now,
      now,
    );
    const id = Number(lastInsertRowid);
    const number = `HT-${10000 + id}`;
    setNumber.run(number, id);
    for (const i of items) insertItem.run(id, i.sku, i.name, i.size, i.qty, Math.round(i.unitPrice * 100), i.image);
    db.exec("COMMIT");
    return getOrder(number)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getOrder(number: string): Order | null {
  const row = byNumber.get(number) as OrderRow | undefined;
  return row ? toOrder(row) : null;
}

/** Customer lookup: the phone on the order acts as the password, so order numbers alone reveal nothing. */
export function findOrderForCustomer(number: string, phone: string): Order {
  const order = getOrder(number.trim().toUpperCase());
  if (!order || normalizePhone(order.customer.phone) !== normalizePhone(phone)) {
    throw new HttpError(404, "We couldn't find an order with that number and phone.");
  }
  return order;
}

export function listOrders(status?: string): Order[] {
  const rows = (
    status && (ORDER_STATUSES as readonly string[]).includes(status)
      ? db.prepare("SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 200").all(status)
      : db.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 200").all()
  ) as unknown as OrderRow[];
  return rows.map(toOrder);
}

export function updateStatus(number: string, next: string): Order {
  const order = getOrder(number);
  if (!order) throw new HttpError(404, "Order not found.");
  if (!(ORDER_STATUSES as readonly string[]).includes(next)) throw new HttpError(400, "Unknown status.");
  const to = next as OrderStatus;
  if (!TRANSITIONS[order.status].includes(to)) {
    throw new HttpError(409, `An order that is "${order.status}" can't move to "${to}".`);
  }
  const paid = to === "delivered" ? "paid" : order.paymentStatus;
  db.prepare("UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE number = ?").run(to, paid, new Date().toISOString(), number);
  return getOrder(number)!;
}

export function stats() {
  const rows = db.prepare("SELECT status, COUNT(*) AS n, SUM(total_cents) AS cents FROM orders GROUP BY status").all() as unknown as {
    status: OrderStatus;
    n: number;
    cents: number;
  }[];
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  let toCollect = 0;
  let collected = 0;
  for (const r of rows) {
    byStatus[r.status] = r.n;
    if (["pending", "confirmed", "out_for_delivery"].includes(r.status)) toCollect += r.cents;
    if (r.status === "delivered") collected += r.cents;
  }
  return { byStatus, cashToCollect: toCollect / 100, cashCollected: collected / 100 };
}
