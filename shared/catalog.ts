/**
 * Single source of truth for what Hangtime sells.
 * The client imports it to render the shop; the server imports it to price and validate orders,
 * so a price changed in the browser can never change what an order costs.
 */

export const FREE_SHIPPING_THRESHOLD = 150;
export const DELIVERY_FEE = 8;
/** Largest order total accepted for cash on delivery. */
export const COD_MAX_TOTAL = 1500;
export const MAX_QTY_PER_LINE = 10;

export const APPAREL_SIZES = ["S", "M", "L", "XL"] as const;
export const SHOE_SIZES = [38, 39, 40, 41, 42, 43, 44, 45, 46, 47] as const;

export type ProductKind = "apparel" | "shoe";

export interface Product {
  sku: string;
  name: string;
  price: number;
  kind: ProductKind;
  /** File name inside /img. */
  image: string;
  /** Sizes that cannot be ordered. */
  soldOut: string[];
}

export interface LookItem {
  sku: string;
  /** Hotspot position on the model photo, in percent. */
  x: number;
  y: number;
}

export interface Look {
  name: string;
  image: string;
  items: LookItem[];
}

export interface ShoeInfo {
  sku: string;
  short: string;
  type: string;
  badge: string;
  desc: string;
}

export interface RackInfo {
  sku: string;
  /** Display height in px on desktop. */
  height: number;
  /** True when the photo has no hanger of its own, so the UI draws a clip. */
  clip?: boolean;
  desc: string;
}

const apparel = (sku: string, name: string, price: number, image: string): Product => ({ sku, name, price, kind: "apparel", image, soldOut: [] });
const shoe = (sku: string, name: string, price: number, image: string, soldOut: number[] = []): Product => ({
  sku,
  name,
  price,
  kind: "shoe",
  image,
  soldOut: soldOut.map(String),
});

export const products: Product[] = [
  // Gallery Opening
  apparel("sun-faded-denim-jacket", "Sun-Faded Denim Jacket", 148, "m3.jpg"),
  apparel("snap-track-pant", "Snap Track Pant", 118, "m3.jpg"),
  shoe("leather-derby", "Leather Derby", 160, "m3.jpg"),
  // Night Shift
  apparel("leather-coach-jacket", "Leather Coach Jacket", 220, "m6.jpg"),
  apparel("bolt-panel-trouser", "Bolt Panel Trouser", 140, "m6.jpg"),
  shoe("chunky-derby", "Chunky Derby", 170, "m6.jpg"),
  // Off Duty
  apparel("camp-collar-shirt", "Camp Collar Shirt", 72, "m4.jpg"),
  apparel("shredded-baggy-denim", "Shredded Baggy Denim", 124, "m4.jpg"),
  shoe("court-low-grey", "Court Low Grey", 120, "m4.jpg"),
  // Weekend Market
  apparel("seersucker-overshirt", "Seersucker Overshirt", 84, "m7.jpg"),
  apparel("pocket-tee-forest", "Pocket Tee Forest", 38, "m7.jpg"),
  apparel("cropped-chino-stone", "Cropped Chino Stone", 78, "m7.jpg"),
  shoe("canvas-slip-on", "Canvas Slip-On", 60, "m7.jpg"),
  // Cold Front
  apparel("heavyweight-hoodie-cobalt", "Heavyweight Hoodie Cobalt", 88, "m5.jpg"),
  apparel("pleat-wide-trouser", "Pleat Wide Trouser", 92, "m5.jpg"),
  // Varsity
  apparel("cable-knit-vest", "Cable Knit Vest", 76, "m8.jpg"),
  apparel("cargo-twill-khaki", "Cargo Twill Khaki", 98, "m8.jpg"),
  shoe("leather-chelsea-boot", "Leather Chelsea Boot", 180, "m8.jpg"),
  // Rust Season
  apparel("wool-overcoat-rust", "Wool Overcoat Rust", 260, "m9.jpg"),
  apparel("pleat-trouser-oxblood", "Pleat Trouser Oxblood", 110, "m9.jpg"),
  shoe("lug-sole-boot", "Lug Sole Boot", 190, "m9.jpg"),
  // Footwear line
  shoe("court-01-sand", "Court 01 Sand", 140, "s1.png", [47]),
  shoe("court-02-gum", "Court 02 Gum", 120, "s2.png", [38, 46]),
  shoe("court-03-stone", "Court 03 Stone", 150, "s4.png", [45, 46, 47]),
  // The Rack
  apparel("heavy-tee-white", "Heavy Tee White", 42, "r1.png"),
  apparel("copper-bomber", "Copper Bomber", 138, "r3.png"),
  apparel("sherpa-denim-jacket", "Sherpa Denim Jacket", 158, "r4.png"),
  apparel("straight-rigid-jean", "Straight Rigid Jean", 96, "r5.png"),
  apparel("peach-knit-sweater", "Peach Knit Sweater", 98, "r6.png"),
];

export const productsBySku = new Map(products.map((p) => [p.sku, p]));

export function getProduct(sku: string): Product {
  const p = productsBySku.get(sku);
  if (!p) throw new Error(`Unknown product: ${sku}`);
  return p;
}

export function sizesFor(p: Product): string[] {
  return p.kind === "shoe" ? SHOE_SIZES.map(String) : [...APPAREL_SIZES];
}

export function defaultSizeFor(p: Product): string {
  return sizesFor(p).find((s) => !p.soldOut.includes(s) && (p.kind === "shoe" ? s === "42" : s === "M")) ?? sizesFor(p).find((s) => !p.soldOut.includes(s))!;
}

export function deliveryFeeFor(subtotal: number): number {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : DELIVERY_FEE;
}

const at = (sku: string, x: number, y: number): LookItem => ({ sku, x, y });

export const looks: Look[] = [
  { name: "Gallery Opening", image: "m3.jpg", items: [at("sun-faded-denim-jacket", 50, 47), at("snap-track-pant", 55, 75), at("leather-derby", 56, 92)] },
  { name: "Night Shift", image: "m6.jpg", items: [at("leather-coach-jacket", 40, 48), at("bolt-panel-trouser", 52, 72), at("chunky-derby", 48, 91)] },
  { name: "Off Duty", image: "m4.jpg", items: [at("camp-collar-shirt", 55, 40), at("shredded-baggy-denim", 48, 68), at("court-low-grey", 30, 92)] },
  { name: "Weekend Market", image: "m7.jpg", items: [at("seersucker-overshirt", 35, 42), at("pocket-tee-forest", 48, 46), at("cropped-chino-stone", 45, 68), at("canvas-slip-on", 36, 89)] },
  { name: "Cold Front", image: "m5.jpg", items: [at("heavyweight-hoodie-cobalt", 50, 55), at("pleat-wide-trouser", 50, 90)] },
  { name: "Varsity", image: "m8.jpg", items: [at("cable-knit-vest", 47, 33), at("cargo-twill-khaki", 52, 62), at("leather-chelsea-boot", 44, 86)] },
  { name: "Rust Season", image: "m9.jpg", items: [at("wool-overcoat-rust", 75, 48), at("heavy-tee-white", 56, 37), at("pleat-trouser-oxblood", 62, 65), at("lug-sole-boot", 61, 84)] },
];

export const shoeLine: ShoeInfo[] = [
  { sku: "court-01-sand", short: "COURT 01", type: "Low-top · Suede + leather", badge: "New", desc: "Tan suede overlays on a white leather base, with an orange heel tab as the only accent." },
  { sku: "court-02-gum", short: "COURT 02", type: "Court · Suede + gum rubber", badge: "Bestseller", desc: "Soft cream suede on a natural gum cupsole. Goes with everything on the rack." },
  { sku: "court-03-stone", short: "COURT 03", type: "Low-top · Tumbled leather", badge: "Limited", desc: "Tumbled grey leather with an orange leather lining. 300 pairs only." },
];

export const rackLine: RackInfo[] = [
  { sku: "heavy-tee-white", height: 330, desc: "280gsm cotton jersey, dropped shoulder, ribbed neck that keeps its shape." },
  { sku: "copper-bomber", height: 370, desc: "Lightweight nylon bomber with a ribbed collar, cuffs and hem." },
  { sku: "sherpa-denim-jacket", height: 380, clip: true, desc: "12oz stone-washed denim with a warm sherpa collar. Lived-in from day one." },
  { sku: "straight-rigid-jean", height: 440, desc: "Raw-feel rigid denim cut straight through the leg. Breaks in with you." },
  { sku: "peach-knit-sweater", height: 330, clip: true, desc: "Chunky cotton knit with a relaxed collar and ribbed hem. Cut oversized." },
];

export const categories = [
  { title: "Outerwear", sub: "Bombers, denim, overcoats", image: "r3.png", section: "essentials", rack: 1 },
  { title: "Tops", sub: "Heavy tees, knits", image: "r1.png", section: "essentials", rack: 0 },
  { title: "Denim", sub: "Straight, wide, rigid", image: "r5.png", section: "essentials", rack: 3 },
  { title: "Footwear", sub: "Court 01 – 03", image: "s1.png", section: "footwear", rack: undefined },
];

export const announcements = [
  "Free delivery on orders over $150",
  "Pay in cash when your order arrives",
  "Court 03 Stone: limited run, 300 pairs",
];

/* ---------- Order API contract ---------- */

export const ORDER_STATUSES = ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Order placed",
  confirmed: "Confirmed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export interface CheckoutCustomer {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
}

export interface CheckoutRequest {
  customer: CheckoutCustomer;
  items: { sku: string; size: string; qty: number }[];
}

export interface OrderLine {
  sku: string;
  name: string;
  size: string;
  qty: number;
  unitPrice: number;
  image: string;
}

export interface Order {
  number: string;
  status: OrderStatus;
  paymentMethod: "cash_on_delivery";
  paymentStatus: "unpaid" | "paid";
  customer: CheckoutCustomer;
  items: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export const money = (n: number) => `$${n.toFixed(2)}`;
