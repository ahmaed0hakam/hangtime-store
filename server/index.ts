import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { timingSafeEqual } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import { looks, products, rackLine, shoeLine, type CheckoutRequest } from "../shared/catalog";
import { db } from "./db";
import { HttpError, createOrder, findOrderForCustomer, listOrders, stats, updateStatus } from "./orders";

// API_PORT wins so a PORT meant for the dev web server (e.g. set by a hosting tool) does not clash.
const PORT = Number(process.env.API_PORT ?? process.env.PORT ?? 3001);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "";
const isProd = process.env.NODE_ENV === "production";

if (!ADMIN_TOKEN || ADMIN_TOKEN.length < 16) {
  console.warn("[api] ADMIN_TOKEN is missing or shorter than 16 characters: the admin API is disabled. Set it in .env.");
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));

/* ---------- Tiny in-memory rate limit for order creation ---------- */
const hits = new Map<string, number[]>();
function rateLimit(max: number, windowMs: number) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return next(new HttpError(429, "Too many orders from this connection. Please wait a few minutes."));
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const header = req.get("authorization") ?? "";
  const given = Buffer.from(header.replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(ADMIN_TOKEN);
  if (ADMIN_TOKEN.length < 16 || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return next(new HttpError(401, "Wrong admin token."));
  }
  next();
}

/* ---------- Public API ---------- */

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/catalog", (_req, res) => {
  res.json({ products, looks, shoes: shoeLine, rack: rackLine, paymentMethods: ["cash_on_delivery"] });
});

app.post("/api/orders", rateLimit(10, 10 * 60_000), (req, res) => {
  const order = createOrder(req.body as CheckoutRequest);
  console.log(`[order] ${order.number} · ${order.items.length} lines · $${order.total.toFixed(2)} COD`);
  res.status(201).json(order);
});

app.post("/api/newsletter", rateLimit(10, 10 * 60_000), (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 200) throw new HttpError(400, "Enter an email address like name@example.com.");
  db.prepare("INSERT OR IGNORE INTO subscribers (email, created_at) VALUES (?, ?)").run(email, new Date().toISOString());
  res.status(201).json({ ok: true });
});

app.get("/api/orders/:number", (req, res) => {
  const phone = String(req.query.phone ?? "");
  if (!phone) throw new HttpError(400, "Enter the phone number used for the order.");
  res.json(findOrderForCustomer(req.params.number, phone));
});

/* ---------- Admin API ---------- */

app.get("/api/admin/orders", requireAdmin, (req, res) => {
  res.json({ orders: listOrders(typeof req.query.status === "string" ? req.query.status : undefined), stats: stats() });
});

app.patch("/api/admin/orders/:number", requireAdmin, (req, res) => {
  res.json(updateStatus(req.params.number, String(req.body?.status ?? "")));
});

app.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found.")));

/* ---------- Frontend (production) ---------- */

const dist = resolve("dist");
if (isProd && existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(resolve(dist, "index.html")));
}

/* ---------- Errors ---------- */

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, fields: err.fields });
  if (err instanceof SyntaxError) return res.status(400).json({ error: "Malformed request." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

app.listen(PORT, () => {
  console.log(`[api] listening on http://localhost:${PORT}${isProd ? " (serving dist/)" : ""}`);
});
