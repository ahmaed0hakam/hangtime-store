import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { COD_MAX_TOTAL, deliveryFeeFor, money, type CheckoutCustomer } from "../../shared/catalog";
import { SizeSelect, thumbStyle } from "../components/CartDrawer";
import { useStore } from "../context/StoreContext";
import { ApiError, api } from "../lib/api";
import { rememberOrderPhone } from "./OrderPage";

const EMPTY: CheckoutCustomer = { name: "", phone: "", email: "", address: "", city: "", postalCode: "", notes: "" };

type FieldName = keyof CheckoutCustomer;

const FIELDS: { name: FieldName; label: string; type?: string; autoComplete: string; required?: boolean; wide?: boolean; placeholder?: string }[] = [
  { name: "name", label: "Full name", autoComplete: "name", required: true, wide: true },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", required: true, placeholder: "+351 912 345 678" },
  { name: "email", label: "Email (optional)", type: "email", autoComplete: "email" },
  { name: "address", label: "Street address", autoComplete: "street-address", required: true, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", required: true },
  { name: "postalCode", label: "Postal code (optional)", autoComplete: "postal-code" },
];

export function Checkout() {
  const { cart, subtotal, count, clearCart } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<CheckoutCustomer>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  const delivery = deliveryFeeFor(subtotal);
  const total = subtotal + delivery;
  const overLimit = total > COD_MAX_TOTAL;

  const set = (name: FieldName, value: string) => {
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    try {
      const order = await api.placeOrder({
        customer: form,
        items: cart.map((l) => ({ sku: l.sku, size: l.size, qty: l.qty })),
      });
      rememberOrderPhone(order.number, form.phone);
      clearCart();
      navigate(`/order/${order.number}`, { state: { justPlaced: true } });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setErrors(err.fields as Partial<Record<FieldName, string>>);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setPlacing(false);
    }
  };

  if (count === 0) {
    return (
      <main className="page wrap narrow">
        <div className="eyebrow">Checkout</div>
        <h1 className="page-title">Your bag is empty.</h1>
        <p className="lede">Add a look, a pair of Courts or something from the rack first.</p>
        <Link className="cta" to="/#looks" style={{ marginTop: 24 }}>Browse the looks</Link>
      </main>
    );
  }

  return (
    <main className="page wrap">
      <div className="eyebrow">Checkout</div>
      <h1 className="page-title">Where should we deliver?</h1>

      <div className="checkout">
        <form className="panel" onSubmit={submit} noValidate>
          <h2 className="panel-title">Delivery details</h2>
          <div className="fields">
            {FIELDS.map((f) => (
              <label key={f.name} className={`field${f.wide ? " wide" : ""}${errors[f.name] ? " invalid" : ""}`}>
                <span>
                  {f.label}
                  {f.required && <em aria-hidden="true"> *</em>}
                </span>
                <input
                  id={`checkout-${f.name}`}
                  name={f.name}
                  type={f.type ?? "text"}
                  autoComplete={f.autoComplete}
                  required={f.required}
                  placeholder={f.placeholder}
                  value={form[f.name] ?? ""}
                  onChange={(e) => set(f.name, e.target.value)}
                  aria-invalid={!!errors[f.name]}
                />
                {errors[f.name] && <small>{errors[f.name]}</small>}
              </label>
            ))}
            <label className={`field wide${errors.notes ? " invalid" : ""}`}>
              <span>Delivery notes (optional)</span>
              <textarea
                id="checkout-notes"
                rows={3}
                placeholder="Floor, door code, best time to call…"
                value={form.notes ?? ""}
                onChange={(e) => set("notes", e.target.value)}
              />
              {errors.notes && <small>{errors.notes}</small>}
            </label>
          </div>

          <h2 className="panel-title">Payment</h2>
          <div className="pay-option" role="radiogroup" aria-label="Payment method">
            <div className="radio on" role="radio" aria-checked="true" tabIndex={0}>
              <span className="dot" />
              <div>
                <b>Cash on delivery</b>
                <span>Pay the courier in cash when your order arrives. Please have the exact amount ready: {money(total)}.</span>
              </div>
            </div>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          {overLimit && <p className="form-error">Cash on delivery is limited to orders up to {money(COD_MAX_TOTAL)}. Please remove some items.</p>}

          <button className="cta place" type="submit" disabled={placing || overLimit}>
            {placing ? "Placing order…" : `Place order · Pay ${money(total)} on delivery`}
          </button>
          <p className="fine">We'll call you to confirm before dispatch. Free returns within 30 days.</p>
        </form>

        <aside className="panel summary">
          <h2 className="panel-title">Your order · {count} {count === 1 ? "item" : "items"}</h2>
          <div className="sum-lines">
            {cart.map((l) => (
              <div className="line" key={l.key}>
                <div className="th" style={thumbStyle(l)}>
                  <i className="badge-qty">{l.qty}</i>
                </div>
                <div>
                  <b>{l.name}</b>
                  <div className="qty"><SizeSelect line={l} /></div>
                </div>
                <div className="lp">{money(l.qty * l.price)}</div>
              </div>
            ))}
          </div>
          <dl className="sum-totals">
            <div><dt>Subtotal</dt><dd className="num">{money(subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd className="num">{delivery ? money(delivery) : "Free"}</dd></div>
            <div className="grand"><dt>Pay on delivery</dt><dd className="num">{money(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </main>
  );
}
