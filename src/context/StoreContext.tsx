import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultSizeFor, productsBySku } from "../../shared/catalog";
import { imgUrl } from "../lib/img";

export interface CartLine {
  key: string;
  sku: string;
  size: string;
  qty: number;
  /** Where the item was added from, e.g. "Rust Season look". */
  note?: string;
  /** CSS background-position for a crop of a model photo; absent for product cutouts. */
  pos?: string;
}

export interface CartLineView extends CartLine {
  name: string;
  price: number;
  img: string;
  kind: "apparel" | "shoe";
}

interface AddOptions {
  size?: string;
  pos?: string;
  note?: string;
  quiet?: boolean;
}

interface StoreState {
  cart: CartLineView[];
  count: number;
  subtotal: number;
  add: (sku: string, opts?: AddOptions) => void;
  changeQty: (key: string, delta: number) => void;
  changeSize: (key: string, size: string) => void;
  clearCart: () => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  bagPulse: number;
  toast: string | null;
  showToast: (msg: string) => void;
  /** Which look / shoe / rack item is selected, so search and category tiles can drive the shelves. */
  lookIdx: number;
  setLookIdx: (i: number) => void;
  shoeIdx: number;
  setShoeIdx: (i: number) => void;
  rackIdx: number;
  setRackIdx: (i: number) => void;
}

const StoreContext = createContext<StoreState | null>(null);
const STORAGE_KEY = "hangtime-bag-v2";
const keyOf = (sku: string, size: string) => `${sku}|${size}`;

function loadCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as CartLine[];
    // Drop anything the catalog no longer sells.
    return raw.filter((l) => productsBySku.has(l.sku));
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadCart);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagPulse, setBagPulse] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [lookIdx, setLookIdx] = useState(0);
  const [shoeIdx, setShoeIdx] = useState(0);
  const [rackIdx, setRackIdx] = useState(0);
  const toastTimer = useRef<number>();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage unavailable: the bag still works for this visit */
    }
  }, [lines]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const add = useCallback(
    (sku: string, opts: AddOptions = {}) => {
      const product = productsBySku.get(sku);
      if (!product) return;
      const size = opts.size ?? defaultSizeFor(product);
      const key = keyOf(sku, size);
      setLines((prev) =>
        prev.some((l) => l.key === key)
          ? prev.map((l) => (l.key === key ? { ...l, qty: Math.min(10, l.qty + 1) } : l))
          : [...prev, { key, sku, size, qty: 1, note: opts.note, pos: opts.pos }],
      );
      setBagPulse((n) => n + 1);
      if (!opts.quiet) showToast(`${product.name} (${size}) added — $${product.price.toFixed(2)}`);
    },
    [showToast],
  );

  const changeQty = useCallback((key: string, delta: number) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, qty: Math.min(10, l.qty + delta) } : l)).filter((l) => l.qty > 0));
  }, []);

  const changeSize = useCallback((key: string, size: string) => {
    setLines((prev) => {
      const line = prev.find((l) => l.key === key);
      if (!line) return prev;
      const newKey = keyOf(line.sku, size);
      const existing = prev.find((l) => l.key === newKey);
      if (existing) {
        // Merge into the line that already has this size.
        return prev.filter((l) => l.key !== key).map((l) => (l.key === newKey ? { ...l, qty: Math.min(10, l.qty + line.qty) } : l));
      }
      return prev.map((l) => (l.key === key ? { ...l, key: newKey, size } : l));
    });
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const cart = useMemo<CartLineView[]>(
    () =>
      lines.map((l) => {
        const p = productsBySku.get(l.sku)!;
        return { ...l, name: p.name, price: p.price, img: imgUrl(p.image), kind: p.kind };
      }),
    [lines],
  );

  const value = useMemo<StoreState>(
    () => ({
      cart,
      count: cart.reduce((s, l) => s + l.qty, 0),
      subtotal: cart.reduce((s, l) => s + l.qty * l.price, 0),
      add,
      changeQty,
      changeSize,
      clearCart,
      bagOpen,
      setBagOpen,
      bagPulse,
      toast,
      showToast,
      lookIdx,
      setLookIdx,
      shoeIdx,
      setShoeIdx,
      rackIdx,
      setRackIdx,
    }),
    [cart, add, changeQty, changeSize, clearCart, bagOpen, bagPulse, toast, showToast, lookIdx, shoeIdx, rackIdx],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
