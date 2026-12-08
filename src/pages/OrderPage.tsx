import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { STATUS_LABELS, money, type Order, type OrderStatus } from "../../shared/catalog";
import { thumbStyle } from "../components/CartDrawer";
import { ApiError, api } from "../lib/api";
import { imgUrl } from "../lib/img";

const PHONE_KEY = "hangtime-order-phones";

/** Remember which phone placed which order (this browser only), so the confirmation page can load it. */
export function rememberOrderPhone(number: string, phone: string) {
  try {
    const all = JSON.parse(sessionStorage.getItem(PHONE_KEY) ?? "{}");
    sessionStorage.setItem(PHONE_KEY, JSON.stringify({ ...all, [number]: phone }));
  } catch {
    /* ignore */
  }
}

function recallOrderPhone(number: string): string {
  try {
    return JSON.parse(sessionStorage.getItem(PHONE_KEY) ?? "{}")[number] ?? "";
  } catch {
    return "";
  }
}

const STEPS: OrderStatus[] = ["pending", "confirmed", "out_for_delivery", "delivered"];

export function OrderPage() {
  const { number = "" } = useParams();
  const location = useLocation();
  const justPlaced = (location.state as { justPlaced?: boolean } | null)?.justPlaced;
  const [phone, setPhone] = useState(() => recallOrderPhone(number));
  const [phoneInput, setPhoneInput] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!phone) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getOrder(number, phone)
      .then((o) => {
        if (cancelled) return;
        setOrder(o);
        rememberOrderPhone(o.number, phone);
      })
      .catch((e) => !cancelled && setError(e instanceof ApiError ? e.message : "Couldn't load the order."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [number, phone]);

  if (!order) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      setPhone(phoneInput);
    };
    return (
      <main className="page wrap narrow">
        <div className="eyebrow">Order {number}</div>
        <h1 className="page-title">{loading ? "Loading your order…" : "Confirm it's you."}</h1>
        {!loading && (
          <form className="panel track-form" onSubmit={submit}>
            <label className={`field${error ? " invalid" : ""}`}>
              <span>Phone number used for this order</span>
              <input id="order-phone" type="tel" autoComplete="tel" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
              {error && <small>{error}</small>}
            </label>
            <button className="cta" type="submit" disabled={!phoneInput.trim()}>Show order</button>
          </form>
        )}
      </main>
    );
  }

  const cancelled = order.status === "cancelled";
  const stepIdx = STEPS.indexOf(order.status);

  return (
    <main className="page wrap">
      {justPlaced && (
        <div className="success">
          <b>Thank you, {order.customer.name.split(" ")[0]}! Your order is in.</b>
          <span>We'll call {order.customer.phone} to confirm before dispatch. Keep your order number: you'll need it to track the delivery.</span>
        </div>
      )}
      <div className="eyebrow">Order {order.number} · placed {new Date(order.createdAt).toLocaleString()}</div>
      <h1 className="page-title">{cancelled ? "This order was cancelled." : STATUS_LABELS[order.status]}</h1>

      {!cancelled && (
        <ol className="timeline">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= stepIdx ? "done" : undefined}>
              <span className="dot" />
              {STATUS_LABELS[s]}
            </li>
          ))}
        </ol>
      )}

      <div className="checkout">
        <section className="panel">
          <h2 className="panel-title">Delivery</h2>
          <p className="addr">
            {order.customer.name}
            <br />
            {order.customer.address}
            <br />
            {order.customer.city}
            {order.customer.postalCode ? ` ${order.customer.postalCode}` : ""}
            <br />
            {order.customer.phone}
          </p>
          {order.customer.notes && <p className="fine">Notes: {order.customer.notes}</p>}

          <h2 className="panel-title">Payment</h2>
          <div className="cod-box">
            <b>Cash on delivery · {order.paymentStatus === "paid" ? "Paid" : "Not paid yet"}</b>
            <span>
              {order.paymentStatus === "paid"
                ? `The courier collected ${money(order.total)}.`
                : cancelled
                  ? "Nothing to pay."
                  : `Pay ${money(order.total)} in cash to the courier when your order arrives.`}
            </span>
          </div>
          <Link className="cta ghost" to="/" style={{ marginTop: 20 }}>Continue shopping</Link>
        </section>

        <aside className="panel summary">
          <h2 className="panel-title">Items</h2>
          <div className="sum-lines">
            {order.items.map((l) => (
              <div className="line" key={l.sku + l.size}>
                <div className="th" style={thumbStyle({ img: imgUrl(l.image), pos: l.image.startsWith("m") ? "50% 50%" : undefined })}>
                  <i className="badge-qty">{l.qty}</i>
                </div>
                <div>
                  <b>{l.name}</b>
                  <span>{/^\d+$/.test(l.size) ? `EU ${l.size}` : `Size ${l.size}`}</span>
                </div>
                <div className="lp">{money(l.qty * l.unitPrice)}</div>
              </div>
            ))}
          </div>
          <dl className="sum-totals">
            <div><dt>Subtotal</dt><dd className="num">{money(order.subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd className="num">{order.deliveryFee ? money(order.deliveryFee) : "Free"}</dd></div>
            <div className="grand"><dt>Total (cash)</dt><dd className="num">{money(order.total)}</dd></div>
          </dl>
        </aside>
      </div>
    </main>
  );
}
