import { looks } from "../../shared/catalog";
import { useStore } from "../context/StoreContext";
import { imgUrl } from "../lib/img";

const heroImage = imgUrl("m9.jpg");

const FEATURED = looks.findIndex((l) => l.name === "Rust Season");

export function Hero() {
  const { setLookIdx } = useStore();
  return (
    <section className="hero" style={{ paddingBlock: 0 }}>
      <div className="wrap">
        <div>
          <div className="eyebrow">Winter '26 Collection</div>
          <h1>Built heavy. Worn loose.</h1>
          <p className="lede">
            Heavyweight menswear cut boxy and made to hang right. Designed in Lisbon, made in Portugal, built to outlast the trend cycle.
          </p>
          <div className="ctas">
            <a className="cta" href="#looks">Shop the looks</a>
            <a className="cta ghost" href="#footwear">Shop footwear</a>
          </div>
          <div className="facts">
            <div><b>480gsm</b>fleece weight</div>
            <div><b>12oz</b>selvedge-style denim</div>
            <div><b>30 days</b>free returns</div>
          </div>
        </div>
        <div className="hero-img">
          <img src={heroImage} alt="Model in a rust wool overcoat, white tee and oxblood trousers" />
          <div className="chip">
            <div>
              <b>Rust Season</b>
              <span>Wool Overcoat · Pleat Trouser · Lug Sole Boot</span>
            </div>
            <a href="#looks" onClick={() => setLookIdx(FEATURED)}>Shop look →</a>
          </div>
        </div>
      </div>
    </section>
  );
}
