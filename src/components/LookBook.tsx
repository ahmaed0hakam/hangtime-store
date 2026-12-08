import { useEffect, useRef, useState } from "react";
import { getProduct, looks, money } from "../../shared/catalog";
import { useStore } from "../context/StoreContext";
import { imgUrl } from "../lib/img";
import { centerInStrip } from "../lib/scroll";

export function LookBook() {
  const { lookIdx, setLookIdx, add, showToast } = useStore();
  const stripRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const look = looks[lookIdx];
  const lookImg = imgUrl(look.image);
  const items = look.items.map((it) => ({ ...it, product: getProduct(it.sku) }));
  const total = items.reduce((s, it) => s + it.product.price, 0);

  useEffect(() => {
    centerInStrip(stripRef.current, stripRef.current?.children[lookIdx]);
  }, [lookIdx]);

  const flashItem = (k: number) => {
    centerInStrip(itemsRef.current, itemsRef.current?.children[k]);
    setFlash(k);
    window.setTimeout(() => setFlash(null), 1200);
  };

  const addOne = (k: number, quiet = false) =>
    add(items[k].sku, { pos: `${items[k].x}% ${items[k].y}%`, note: `${look.name} look`, quiet });

  const addAll = () => {
    items.forEach((_, k) => addOne(k, true));
    showToast(`${look.name} look added — ${items.length} pieces. Pick sizes in your bag.`);
  };

  return (
    <section id="looks">
      <div className="wrap">
        <div className="head">
          <div>
            <div className="eyebrow">Lookbook · {looks.length} outfits</div>
            <h2>Try the Look.</h2>
          </div>
          <p className="lede">Tap a model to see the fit. Tap a dot to find the piece. Add one item or the whole outfit.</p>
        </div>

        <div className="strip" ref={stripRef}>
          {looks.map((l, i) => (
            <button
              key={l.name}
              className={`model${i === lookIdx ? " on" : ""}`}
              aria-label={`Look: ${l.name}`}
              aria-pressed={i === lookIdx}
              onClick={() => setLookIdx(i)}
            >
              <img src={imgUrl(l.image)} alt={`Model wearing the ${l.name} look`} loading="lazy" />
              {l.items.map((it, k) => (
                <span
                  key={it.sku}
                  className="hot"
                  style={{ left: `${it.x}%`, top: `${it.y}%` }}
                  onClick={(e) => {
                    if (i !== lookIdx) return;
                    e.stopPropagation();
                    flashItem(k);
                  }}
                >
                  {k + 1}
                </span>
              ))}
              <span className="tagname">{l.name}</span>
            </button>
          ))}
        </div>

        <div className="lookbar">
          <div>
            <p className="lookname">{look.name}</p>
            <div className="lookmeta">{items.length} pieces · tap the dots on the photo</div>
          </div>
          <button className="cta" onClick={addAll}>
            Add full look — <span className="num">{money(total)}</span>
          </button>
          <div className="items" ref={itemsRef}>
            {items.map((it, k) => (
              <button key={it.sku} className={`item${flash === k ? " flash" : ""}`} aria-label={`Add ${it.product.name}`} onClick={() => addOne(k)}>
                <div className="sw" style={{ backgroundImage: `url(${lookImg})`, backgroundPosition: `${it.x}% ${it.y}%` }}>
                  <i>{k + 1}</i>
                </div>
                <div>
                  <b>{it.product.name}</b>
                  <span>{money(it.product.price)}</span>
                </div>
                <span className="plus">+</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
