import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <main className="page wrap narrow">
      <div className="eyebrow">404</div>
      <h1 className="page-title">This page isn't on the rail.</h1>
      <p className="lede">The link may be old or mistyped.</p>
      <Link className="cta" to="/" style={{ marginTop: 24 }}>Back to the shop</Link>
    </main>
  );
}
