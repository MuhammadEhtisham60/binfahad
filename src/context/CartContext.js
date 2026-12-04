"use client";
import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { totals } from "@/lib/cart-math";

const KEY = "fa-cart-v1";
const Ctx = createContext(null);

const lineId = (id, color) => `${id}::${color || ""}`;

function reducer(state, a) {
  switch (a.type) {
    case "hydrate": return a.items;
    case "add": {
      const lid = lineId(a.item.id, a.item.color);
      const ex = state.find((i) => i.lid === lid);
      const max = a.item.stock;
      if (ex) return state.map((i) => (i.lid === lid ? { ...i, stock: max, qty: Math.min(max, i.qty + a.item.qty) } : i));
      return [...state, { ...a.item, lid, qty: Math.min(max, a.item.qty) }];
    }
    case "qty": return state.map((i) => (i.lid === a.lid ? { ...i, qty: Math.max(1, Math.min(i.stock, a.qty)) } : i));
    case "remove": return state.filter((i) => i.lid !== a.lid);
    case "clear": return [];
    default: return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, []);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) dispatch({ type: "hydrate", items: raw });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2800); return () => clearTimeout(t); }, [toast]);

  const value = useMemo(() => ({
    items, ready, toast,
    count: items.reduce((s, i) => s + i.qty, 0),
    ...totals(items),
    add: (p, color, qty = 1) => {
      if (p.stock < 1) return false;
      dispatch({ type: "add", item: { id: p.id, slug: p.slug, name: p.name, quality: p.quality, price: p.price, image: p.images[0] || "", color: color || "", qty, stock: p.stock, sku: p.sku } });
      setToast(`${p.name} added to bag`);
      return true;
    },
    setQty: (lid, qty) => dispatch({ type: "qty", lid, qty }),
    remove: (lid) => dispatch({ type: "remove", lid }),
    clear: () => dispatch({ type: "clear" }),
  }), [items, ready, toast]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);
