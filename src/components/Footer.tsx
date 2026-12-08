import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { IS_DEMO } from "../lib/apiError";

const COLUMNS = [
  { title: "Shop", links: [["New In", "/#looks"], ["Lookbook", "/#looks"], ["Footwear", "/#footwear"], ["Essentials", "/#essentials"]] },
  { title: "Help", links: [["Track your order", "/track"], ["Shipping", "/#newsletter"], ["Returns", "/#newsletter"], ["Size guide", "/#footwear"]] },
  { title: "Company", links: [["Our story", "/#story"], ["Workshops", "/#story"], ["Newsletter", "/#newsletter"]] },
];

export function Footer() {
  return (
    <footer>
      <div className="wrap foot">
        <div>
          <Logo />
          <p>Heavyweight menswear, designed in Lisbon and made in small runs in northern Portugal.</p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4>{col.title}</h4>
            <ul>
              {col.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap legal">
        <span>© 2026 Hangtime Clothing Co.</span>
        <span>{IS_DEMO ? "Demo store: orders are saved in your browser only" : "Payment: cash on delivery"}</span>
      </div>
    </footer>
  );
}
