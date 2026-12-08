import { useEffect, useRef, useState, type CSSProperties } from "react";
import { APPAREL_SIZES, getProduct, money, rackLine } from "../../shared/catalog";
import { useStore } from "../context/StoreContext";
import { imgUrl } from "../lib/img";
import { centerInStrip } from "../lib/scroll";

function Clip({ withClip }: { withClip?: boolean }) {
  return (
    <svg className="clip" viewBox="0 0 30 22" aria-hidden="true">
      <path d={withClip ? "M15 1 Q21 1 21 6 Q21 10 15 11 L15 16" : "M15 1 Q21 1 21 6 Q21 10 15 11 L15 22"} stroke="#8d8d87" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {withClip && <rect x="9" y="15" width="12" height="6" rx="1.5" fill="#6e6e69" />}
    </svg>
  );
}

export function Rack() {
  const { rackIdx, setRackIdx, add } = useStore();
  const railRef = useRef<HTMLDivElement>(null);
  const [swing, setSwing] = useState({ idx: -1, n: 0 });
  const [size, setSize] = useState<string>("M");
  const info = rackLine[rackIdx];
  const item = getProduct(info.sku);

  useEffect(() => {
    centerInStrip(railRef.current, railRef.current?.children[rackIdx]);
  }, [rackIdx]);

  const select = (i: number) => {
    setRackIdx(i);
    setSwing((s) => ({ idx: i, n: s.n + 1 }));
  };

  return (
    <section id="essentials">
      <div className="wrap">
        <div className="head">
          <div>
            <div className="eyebrow">Essentials</div>
            <h2>The Rack.</h2>
          </div>
          <p className="lede">The pieces we never stop making. Swipe along the rail and tap one to take it down.</p>
        </div>

        <div className="rack">
          <div className="rail" />
          <div className="hangers" ref={railRef}>
            {rackLine.map((g, i) => {
              const p = getProduct(g.sku);
              const swinging = swing.idx === i;
              return (
                <button
                  // a new key on each tap replays the swing animation
                  key={swinging ? `${g.sku}-${swing.n}` : g.sku}
                  className={`hanger${i === rackIdx ? " on" : ""}${swinging ? " swing" : ""}`}
                  aria-label={p.name}
                  aria-pressed={i === rackIdx}
                  style={{ "--h": g.height } as CSSProperties}
                  onClick={() => select(i)}
                >
                  <Clip withClip={g.clip} />
                  <span className="ph">
                    <img src={imgUrl(p.image)} alt={p.name} loading="lazy" />
                  </span>
                  <span className="price-tag">{money(p.price)}</span>
                </button>
              );
            })}
          </div>
          <div className="dots">
            {rackLine.map((g, i) => (
              <i key={g.sku} className={i === rackIdx ? "on" : undefined} />
            ))}
          </div>
          <div className="rack-info">
            <div>
              <h3>{item.name}</h3>
              <p>{info.desc}</p>
              <div className="size-pills" role="group" aria-label="Size">
                {APPAREL_SIZES.map((s) => (
                  <button key={s} aria-pressed={s === size} onClick={() => setSize(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <button className="cta" onClick={() => add(item.sku, { size })}>
              Add {size} — <span className="num">{money(item.price)}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
