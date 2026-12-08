/**
 * Order rules shared by the API server and the browser-only demo build (GitHub Pages).
 * Pure functions: no database, no Node APIs.
 */
import {
  COD_MAX_TOTAL,
  MAX_QTY_PER_LINE,
  deliveryFeeFor,
  productsBySku,
  sizesFor,
  type CheckoutCustomer,
  type OrderLine,
  type OrderStatus,
} from "./catalog";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Keep digits and a leading +, so "+351 912 345 678" and "+351912345678" match. */
export const normalizePhone = (v: string) => v.replace(/(?!^\+)[^\d]/g, "");

export function validateCustomer(raw: unknown): CheckoutCustomer {
  const c = (raw ?? {}) as Record<string, unknown>;
  const customer: CheckoutCustomer = {
    name: str(c.name),
    phone: normalizePhone(str(c.phone)),
    email: str(c.email) || undefined,
    address: str(c.address),
    city: str(c.city),
    postalCode: str(c.postalCode) || undefined,
    notes: str(c.notes) || undefined,
  };
  const fields: Record<string, string> = {};
  if (customer.name.length < 2) fields.name = "Enter your full name.";
  if (customer.name.length > 80) fields.name = "Name is too long.";
  if (!/^\+?\d{7,15}$/.test(customer.phone)) fields.phone = "Enter a phone number the courier can call, 7 to 15 digits.";
  if (customer.email && !/^\S+@\S+\.\S+$/.test(customer.email)) fields.email = "Enter a valid email or leave it empty.";
  if (customer.address.length < 5) fields.address = "Enter your street address.";
  if (customer.address.length > 200) fields.address = "Address is too long.";
  if (customer.city.length < 2) fields.city = "Enter your city.";
  if ((customer.notes?.length ?? 0) > 300) fields.notes = "Keep delivery notes under 300 characters.";
  if (Object.keys(fields).length) throw new HttpError(400, "Please check the highlighted fields.", fields);
  return customer;
}

/** Looks up real prices, merges duplicate lines and rejects bad sizes, sold-out sizes and quantities. */
export function priceItems(raw: unknown): OrderLine[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(400, "Your bag is empty.");
  if (raw.length > 30) throw new HttpError(400, "Too many different items in one order.");
  const merged = new Map<string, OrderLine>();
  for (const r of raw as Record<string, unknown>[]) {
    const product = productsBySku.get(str(r?.sku));
    if (!product) throw new HttpError(400, "One of the items is no longer available. Please refresh the page.");
    const size = str(r.size);
    if (!sizesFor(product).includes(size)) throw new HttpError(400, `Pick a valid size for ${product.name}.`);
    if (product.soldOut.includes(size)) throw new HttpError(409, `${product.name} is sold out in size ${size}.`);
    const qty = Number(r.qty);
    if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, `Invalid quantity for ${product.name}.`);
    const key = `${product.sku}|${size}`;
    const line = merged.get(key) ?? { sku: product.sku, name: product.name, size, qty: 0, unitPrice: product.price, image: product.image };
    line.qty += qty;
    if (line.qty > MAX_QTY_PER_LINE) throw new HttpError(400, `You can order up to ${MAX_QTY_PER_LINE} of ${product.name} in one size.`);
    merged.set(key, line);
  }
  return [...merged.values()];
}

/** Totals in cents, with the cash-on-delivery cap enforced. */
export function totalsFor(items: OrderLine[]) {
  const subtotalCents = items.reduce((s, i) => s + Math.round(i.unitPrice * 100) * i.qty, 0);
  const deliveryCents = Math.round(deliveryFeeFor(subtotalCents / 100) * 100);
  const totalCents = subtotalCents + deliveryCents;
  if (totalCents > COD_MAX_TOTAL * 100) {
    throw new HttpError(400, `Cash on delivery is limited to orders up to $${COD_MAX_TOTAL}. Please split your order.`);
  }
  return { subtotalCents, deliveryCents, totalCents };
}

/** Allowed moves for a cash-on-delivery order. Delivered means the courier collected the cash. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
