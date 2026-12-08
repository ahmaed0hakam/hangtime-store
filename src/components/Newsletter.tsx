import { useState, type FormEvent } from "react";
import { ApiError, api } from "../lib/api";

const PERKS = [
  { title: "Free shipping over $150", sub: "Delivered in 2–4 business days" },
  { title: "30-day free returns", sub: "Try two sizes, keep one" },
  { title: "Washed before it ships", sub: "No surprise shrinkage" },
  { title: "Small-batch runs", sub: "300 pieces per colour" },
];

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.subscribe(email);
      setEmail("");
      setNote("You're on the list. Your 10% code arrives with our next drop.");
    } catch (err) {
      setNote(err instanceof ApiError ? err.message : "Couldn't sign you up. Please try again.");
    }
  };

  return (
    <section id="newsletter">
      <div className="wrap">
        <div className="perks">
          {PERKS.map((p) => (
            <div className="perk" key={p.title}>
              <b>{p.title}</b>
              <span>{p.sub}</span>
            </div>
          ))}
        </div>
        <div className="news">
          <div>
            <h2>Get first dibs.</h2>
            <p>New drops sell out fast. Join the list and get 10% off your first order.</p>
          </div>
          <form onSubmit={submit} noValidate>
            <input id="email" type="email" placeholder="Email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit">Join</button>
          </form>
          <p className="note">{note}</p>
        </div>
      </div>
    </section>
  );
}
