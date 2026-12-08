import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "./Logo";
import { useStore } from "../context/StoreContext";
import { getProduct, looks, rackLine, shoeLine } from "../../shared/catalog";

const NAV = [
  { label: "New In", href: "looks", highlight: true },
  { label: "Looks", href: "looks" },
  { label: "Footwear", href: "footwear" },
  { label: "Essentials", href: "essentials" },
  { label: "Our Story", href: "story" },
];

const SUGGESTIONS = ["Denim", "Jacket", "Court", "Tee", "Boot"];

type Hit = { name: string; section: string; select: () => void };

export function Header() {
  const store = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pulse, setPulse] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Restart the bag "pulse" animation whenever something is added.
  useEffect(() => {
    if (!store.bagPulse) return;
    setPulse(false);
    const id = requestAnimationFrame(() => setPulse(true));
    return () => cancelAnimationFrame(id);
  }, [store.bagPulse]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const catalog = useMemo<Hit[]>(
    () => [
      ...looks.flatMap((l, li) => l.items.map((it) => ({ name: getProduct(it.sku).name, section: "looks", select: () => store.setLookIdx(li) }))),
      ...shoeLine.map((s, si) => ({ name: getProduct(s.sku).name, section: "footwear", select: () => store.setShoeIdx(si) })),
      ...rackLine.map((r, ri) => ({ name: getProduct(r.sku).name, section: "essentials", select: () => store.setRackIdx(ri) })),
    ],
    [],
  );

  const q = query.trim().toLowerCase();
  const hits = q ? catalog.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 8) : [];

  const pick = (hit: Hit) => {
    hit.select();
    setSearchOpen(false);
    navigate(`/#${hit.section}`);
  };

  return (
    <header>
      <div className="wrap">
        <Logo />
        <nav className="main">
          {NAV.map((n) => (
            <Link key={n.label} to={`/#${n.href}`} className={n.highlight ? "new" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <button className="icon-btn" aria-label="Search" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}>
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          </button>
          <Link className="icon-btn hide-sm" to="/track" aria-label="Track your order" title="Track your order">
            <svg viewBox="0 0 24 24"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="m3 7.5 9 4.5 9-4.5M12 12v9" /></svg>
          </Link>
          <button className={`bag${pulse ? " pulse" : ""}`} aria-label="Open bag" onClick={() => store.setBagOpen(true)} onAnimationEnd={() => setPulse(false)}>
            Bag <span className="num">{store.count}</span>
          </button>
          <button className="icon-btn menu-btn" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16" /></svg>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="wrap searchbar">
          <input
            ref={inputRef}
            id="q"
            type="search"
            placeholder="Search jackets, denim, sneakers…"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hits[0]) pick(hits[0]);
              if (e.key === "Escape") setSearchOpen(false);
            }}
          />
          <div className="results">
            {!q &&
              SUGGESTIONS.map((t) => (
                <button key={t} type="button" onClick={() => setQuery(t)}>
                  {t}
                </button>
              ))}
            {q && hits.length === 0 && <span className="eyebrow">No matches for “{query}”</span>}
            {hits.map((h) => (
              <button key={h.name + h.section} type="button" onClick={() => pick(h)}>
                {h.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`wrap mobile-nav${menuOpen ? " open" : ""}`}>
        {NAV.map((n) => (
          <Link key={n.label} to={`/#${n.href}`} onClick={() => setMenuOpen(false)}>
            {n.label}
          </Link>
        ))}
        <Link to="/track" onClick={() => setMenuOpen(false)}>
          Track order
        </Link>
      </div>
    </header>
  );
}
