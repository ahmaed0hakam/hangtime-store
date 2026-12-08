# Hangtime Clothing Co.

Full-stack menswear store: React + TypeScript (Vite) frontend, Express + TypeScript API, SQLite database.
Payment is **cash on delivery only**.

**Live demo:** https://ahmaed0hakam.github.io/hangtime-store/

The demo on GitHub Pages is a static build with no server. It runs the same order rules in the browser
(`shared/rules.ts`) and saves orders in your browser's localStorage, so you can place an order, track it
and manage it at `/admin` (type any token). Run it locally to use the real Express + SQLite backend.

## Run it

Requires Node 22.5 or newer (the database uses Node's built-in `node:sqlite`, so there is nothing else to install).

```bash
npm install
cp .env.example .env   # then set ADMIN_TOKEN to a long random string
npm run dev            # web on http://localhost:5173, API on http://localhost:3001
```

Production:

```bash
npm run build          # type-checks client + server, builds dist/
npm start              # one server on API_PORT: serves the API and the built site
```

## How an order works

1. The customer fills the bag (each item has a size) and checks out at `/checkout` with name, phone and address.
2. The browser sends only product ids, sizes and quantities. The server looks up prices in `shared/catalog.ts`,
   rejects sold-out sizes, adds the $8 delivery fee under $150, caps cash orders at $1,500 and saves the order.
3. The customer gets an order number (`HT-10001`) and can follow it at `/order/HT-10001` or `/track` using their phone number.
4. Staff open `/admin` with `ADMIN_TOKEN` and move each order along:
   **Order placed → Confirmed (phone call) → Out for delivery → Delivered (cash collected)**, or cancel it.

## API

| Method | Path | Who | What |
| --- | --- | --- | --- |
| GET | `/api/catalog` | anyone | products, looks, shoes, rack |
| POST | `/api/orders` | anyone (rate limited) | place a cash-on-delivery order |
| POST | `/api/newsletter` | anyone (rate limited) | `{ "email": "..." }`, saved to the `subscribers` table |
| GET | `/api/orders/:number?phone=` | customer | order status, needs the phone used for the order |
| GET | `/api/admin/orders?status=` | admin (`Authorization: Bearer <ADMIN_TOKEN>`) | latest 200 orders + cash totals |
| PATCH | `/api/admin/orders/:number` | admin | `{ "status": "confirmed" \| "out_for_delivery" \| "delivered" \| "cancelled" }` |

## Structure

- `shared/catalog.ts`: products, prices, sizes, looks, delivery rules and the order types. Used by both sides.
- `server/`: `index.ts` (routes, admin auth, serves `dist/` in production), `orders.ts` (validation, pricing, status rules), `db.ts` (SQLite schema).
- `src/`: React app. `pages/` (Home, Checkout, OrderPage, Track, Admin), `components/` (store sections, bag drawer), `context/StoreContext.tsx` (bag saved in localStorage).
- `public/img/`: model photos and product cutouts.
- `data/hangtime.db`: created on first run, git-ignored.

## GitHub Pages demo

`.github/workflows/pages.yml` builds the site with `VITE_DEMO=true` (browser-only API in `src/lib/demoApi.ts`)
and `VITE_BASE=/<repo>/`, copies `index.html` to `404.html` so deep links work, and deploys it on every push to `main`.
