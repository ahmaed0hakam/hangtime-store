import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ORDER_STATUSES, STATUS_LABELS, money, type Order, type OrderStatus } from "../../shared/catalog";
import { ApiError, IS_DEMO, api } from "../lib/api";

const TOKEN_KEY = "hangtime-admin-token";

/** What the admin can do next for an order in each status. */
const ACTIONS: Record<OrderStatus, { to: OrderStatus; label: string; danger?: boolean }[]> = {
  pending: [
    { to: "confirmed", label: "Confirm (called customer)" },
    { to: "cancelled", label: "Cancel", danger: true },
  ],
  confirmed: [
    { to: "out_for_delivery", label: "Hand to courier" },
    { to: "cancelled", label: "Cancel", danger: true },
  ],
  out_for_delivery: [
    { to: "delivered", label: "Delivered · cash collected" },
    { to: "cancelled", label: "Refused at door", danger: true },
  ],
  delivered: [],
  cancelled: [],
};

type Data = Awaited<ReturnType<typeof api.adminOrders>>;

export function Admin() {
  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem(TOKEN_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [tokenInput, setTokenInput] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "">("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await api.adminOrders(token, filter || undefined));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load orders.");
      if (e instanceof ApiError && e.status === 401) {
        setToken("");
        try {
          sessionStorage.removeItem(TOKEN_KEY);
        } catch {
          /* ignore */
        }
      }
    }
  }, [token, filter]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 15000);
    return () => window.clearInterval(id);
  }, [load]);

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    try {
      sessionStorage.setItem(TOKEN_KEY, tokenInput.trim());
    } catch {
      /* ignore */
    }
    setToken(tokenInput.trim());
  };

  const move = async (o: Order, to: OrderStatus) => {
    setBusy(o.number);
    try {
      await api.adminSetStatus(token, o.number, to);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't update the order.");
    } finally {
      setBusy(null);
    }
  };

  if (!token) {
    return (
      <main className="page wrap narrow">
        <div className="eyebrow">Staff only</div>
        <h1 className="page-title">Orders admin</h1>
        <form className="panel track-form" onSubmit={signIn}>
          <label className={`field${error ? " invalid" : ""}`}>
            <span>{IS_DEMO ? "Demo: type any token" : "Admin token (ADMIN_TOKEN in the server's .env)"}</span>
            <input id="admin-token" type="password" autoComplete="off" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} />
            {error && <small>{error}</small>}
          </label>
          <button className="cta" type="submit" disabled={!tokenInput.trim()}>Open orders</button>
        </form>
      </main>
    );
  }

  return (
    <main className="page wrap">
      <div className="head">
        <div>
          <div className="eyebrow">Staff only · refreshes every 15s</div>
          <h1 className="page-title">Orders</h1>
        </div>
        <button className="cta ghost" onClick={() => setToken("")}>Sign out</button>
      </div>

      {data && (
        <div className="stats">
          <div><b className="num">{money(data.stats.cashToCollect)}</b><span>cash still to collect</span></div>
          <div><b className="num">{money(data.stats.cashCollected)}</b><span>cash collected</span></div>
          <div><b className="num">{data.stats.byStatus.pending}</b><span>waiting for a confirmation call</span></div>
          <div><b className="num">{data.stats.byStatus.out_for_delivery}</b><span>out with couriers</span></div>
        </div>
      )}

      <div className="filters" role="group" aria-label="Filter by status">
        <button aria-pressed={filter === ""} onClick={() => setFilter("")}>All</button>
        {ORDER_STATUSES.map((s) => (
          <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {STATUS_LABELS[s]} {data ? `(${data.stats.byStatus[s]})` : ""}
          </button>
        ))}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="orders">
        {data?.orders.length === 0 && <p className="lede">No orders here yet.</p>}
        {data?.orders.map((o) => (
          <article className="order-card" key={o.number}>
            <header>
              <div>
                <b>{o.number}</b>
                <span className={`pill s-${o.status}`}>{STATUS_LABELS[o.status]}</span>
                <span className={`pill ${o.paymentStatus === "paid" ? "s-delivered" : ""}`}>{o.paymentStatus === "paid" ? "Cash collected" : "Cash due"}</span>
              </div>
              <span className="num total">{money(o.total)}</span>
            </header>
            <div className="order-body">
              <div>
                <b>{o.customer.name}</b> · <span className="num">{o.customer.phone}</span>
                <br />
                {o.customer.address}, {o.customer.city} {o.customer.postalCode ?? ""}
                {o.customer.notes && <div className="fine">“{o.customer.notes}”</div>}
              </div>
              <ul>
                {o.items.map((i) => (
                  <li key={i.sku + i.size}>
                    {i.qty} × {i.name} <span className="muted">({/^\d+$/.test(i.size) ? `EU ${i.size}` : i.size})</span>
                  </li>
                ))}
              </ul>
            </div>
            <footer>
              <span className="muted">{new Date(o.createdAt).toLocaleString()}</span>
              <div className="actions">
                {ACTIONS[o.status].map((a) => (
                  <button key={a.to} className={a.danger ? "danger" : undefined} disabled={busy === o.number} onClick={() => move(o, a.to)}>
                    {a.label}
                  </button>
                ))}
              </div>
            </footer>
          </article>
        ))}
      </div>
    </main>
  );
}
