import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, api } from "../lib/api";
import { rememberOrderPhone } from "./OrderPage";

export function Track() {
  const navigate = useNavigate();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const order = await api.getOrder(number.trim().toUpperCase(), phone);
      rememberOrderPhone(order.number, phone);
      navigate(`/order/${order.number}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't look up the order.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page wrap narrow">
      <div className="eyebrow">Track your order</div>
      <h1 className="page-title">Where's my order?</h1>
      <p className="lede">Enter the order number from your confirmation (it starts with HT-) and the phone number you ordered with.</p>
      <form className="panel track-form" onSubmit={submit}>
        <label className="field">
          <span>Order number</span>
          <input id="track-number" placeholder="HT-10001" value={number} onChange={(e) => setNumber(e.target.value)} />
        </label>
        <label className="field">
          <span>Phone</span>
          <input id="track-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="cta" type="submit" disabled={busy || !number.trim() || !phone.trim()}>
          {busy ? "Looking…" : "Track order"}
        </button>
      </form>
    </main>
  );
}
