import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FREE_SHIPPING_THRESHOLD, getProduct, money, sizesFor } from "../../shared/catalog";
import { useStore, type CartLineView } from "../context/StoreContext";

export function thumbStyle(l: Pick<CartLineView, "img" | "pos">) {
  return l.pos
    ? { backgroundImage: `url(${l.img})`, backgroundSize: "420%", backgroundPosition: l.pos }
    : { backgroundImage: `url(${l.img})`, backgroundSize: "contain", backgroundPosition: "center" };
}

export function SizeSelect({ line }: { line: CartLineView }) {
  const { changeSize } = useStore();
  const product = getProduct(line.sku);
  return (
    <select
      className="size-select"
      aria-label={`Size for ${line.name}`}
      value={line.size}
      onChange={(e) => changeSize(line.key, e.target.value)}
    >
      {sizesFor(product).map((s) => (
        <option key={s} value={s} disabled={product.soldOut.includes(s)}>
          {product.kind === "shoe" ? `EU ${s}` : `Size ${s}`}
          {product.soldOut.includes(s) ? " (sold out)" : ""}
        </option>
      ))}
    </select>
  );
}

export function CartDrawer() {
  const { cart, count, subtotal, changeQty, bagOpen, setBagOpen } = useStore();
  const navigate = useNavigate();
  const left = FREE_SHIPPING_THRESHOLD - subtotal;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBagOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setBagOpen]);

  return (
    <>
      <div className={`scrim${bagOpen ? " open" : ""}`} onClick={() => setBagOpen(false)} />
      <aside className={`drawer${bagOpen ? " open" : ""}`} aria-label="Shopping bag" aria-hidden={!bagOpen}>
        <div className="top">
          <h3>Your bag</h3>
          <button className="icon-btn" aria-label="Close bag" onClick={() => setBagOpen(false)}>
            <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="ship">
          {left > 0 ? (
            <>You're <b className="num">{money(left)}</b> away from free delivery.</>
          ) : (
            <b>You've unlocked free delivery.</b>
          )}
          <div className="bar">
            <i style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
          </div>
        </div>

        <div className="lines">
          {count === 0 ? (
            <div className="empty">
              Your bag is empty.
              <br />
              Start with a look or a pair of Courts.
            </div>
          ) : (
            cart.map((l) => (
              <div className="line" key={l.key}>
                <div className="th" style={thumbStyle(l)} />
                <div>
                  <b>{l.name}</b>
                  {l.note && <span>{l.note}</span>}
                  <div className="qty">
                    <SizeSelect line={l} />
                    <button aria-label="Remove one" onClick={() => changeQty(l.key, -1)}>−</button>
                    <span className="num">{l.qty}</span>
                    <button aria-label="Add one" onClick={() => changeQty(l.key, 1)}>+</button>
                  </div>
                </div>
                <div className="lp">{money(l.qty * l.price)}</div>
              </div>
            ))
          )}
        </div>

        <div className="totals">
          <div className="row">
            <span>Subtotal</span>
            <span className="num">{money(subtotal)}</span>
          </div>
          <button
            className="cta"
            disabled={!count}
            onClick={() => {
              setBagOpen(false);
              navigate("/checkout");
            }}
          >
            Checkout · Cash on delivery
          </button>
          <p className="note">You pay the courier in cash when your order arrives.</p>
        </div>
      </aside>
    </>
  );
}
