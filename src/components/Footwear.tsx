import { useEffect, useState } from "react";
import { SHOE_SIZES, getProduct, money, shoeLine } from "../../shared/catalog";
import { useStore } from "../context/StoreContext";
import { imgUrl } from "../lib/img";

export function Footwear() {
  const { shoeIdx, setShoeIdx, add } = useStore();
  const [size, setSize] = useState<string | null>(null);
  const info = shoeLine[shoeIdx];
  const shoe = getProduct(info.sku);

  // Drop the chosen size if it is sold out in the newly picked shoe.
  useEffect(() => {
    if (size && shoe.soldOut.includes(size)) setSize(null);
  }, [shoe, size]);

  return (
    <section id="footwear">
      <div className="wrap">
        <div className="eyebrow">Footwear · Made in Felgueiras, Portugal</div>
        <h2>Pick your pair.</h2>
        <div className="shoe-stage">
          <div className="pedestal">
            <div className="big">{info.short}</div>
            <div className="floor" />
            <div className="float">
              {/* key forces a remount so the slide-in animation replays */}
              <img key={shoe.sku} className="in" src={imgUrl(shoe.image)} alt={shoe.name} />
            </div>
            <span className="badge">{info.badge}</span>
          </div>

          <div className="shoe-info">
            <div className="eyebrow">{info.type}</div>
            <h3>{shoe.name}</h3>
            <div className="price">{money(shoe.price)}</div>
            <p className="shoe-desc">{info.desc}</p>

            <div className="thumbs">
              {shoeLine.map((s, i) => (
                <button key={s.sku} aria-label={getProduct(s.sku).name} aria-pressed={i === shoeIdx} onClick={() => setShoeIdx(i)}>
                  <img src={imgUrl(getProduct(s.sku).image)} alt="" />
                </button>
              ))}
            </div>

            <p className="label">
              <span>Size (EU)</span>
              <span>{size ? `EU ${size} · fits true to size` : `${shoe.soldOut.length} sold out`}</span>
            </p>
            <div className="sizes">
              {SHOE_SIZES.map(String).map((z) => (
                <button key={z} disabled={shoe.soldOut.includes(z)} aria-pressed={z === size} onClick={() => setSize(z)}>
                  {z}
                </button>
              ))}
            </div>

            <button className="cta" disabled={!size} onClick={() => size && add(shoe.sku, { size })}>
              {size ? `Add to bag — ${money(shoe.price)}` : "Select a size"}
            </button>
          </div>
        </div>

        <p className="obsessed">OBSESSED.</p>
        <p>Every Court is cemented and stitched on a natural rubber sole by a family factory in northern Portugal. Ships in 48 hours.</p>
      </div>
    </section>
  );
}
