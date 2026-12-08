import { categories } from "../../shared/catalog";
import { useStore } from "../context/StoreContext";
import { imgUrl } from "../lib/img";

export function Categories() {
  const { setRackIdx } = useStore();
  return (
    <section style={{ paddingTop: 56 }}>
      <div className="wrap">
        <h2 style={{ fontSize: "clamp(28px,4vw,40px)" }}>Shop by category</h2>
        <div className="cats">
          {categories.map((c) => (
            <a
              key={c.title}
              className="cat"
              href={`#${c.section}`}
              onClick={() => {
                if (c.rack !== undefined) setRackIdx(c.rack);
              }}
            >
              <div>
                <b>{c.title}</b>
                <br />
                <span>{c.sub}</span>
              </div>
              <img src={imgUrl(c.image)} alt="" style={c.section === "footwear" ? { height: "52%" } : undefined} />
              <span className="go">Shop →</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
