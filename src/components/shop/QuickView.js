"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import Img from "@/components/ui/Img";
import { useCart } from "@/context/CartContext";
import { formatPKR } from "@/lib/format";
import { StockBadge } from "./ProductCard";

export default function QuickView({ product: p, onClose }) {
  const { add } = useCart();
  const [color, setColor] = useState(p.colors[0]?.name || "");
  const ref = useRef(null);

  useEffect(() => {
    const prev = document.activeElement;
    window.__lenis?.stop();
    document.body.style.overflow = "hidden";
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    ref.current?.focus();
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
      window.__lenis?.start();
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-ink/80 grid place-items-center p-4" onClick={onClose} data-lenis-prevent>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Quick view: ${p.name}`}
        onClick={(e) => e.stopPropagation()} className="bg-smoke max-w-4xl w-full max-h-[92vh] overflow-y-auto grid md:grid-cols-2 relative outline-none">
        <button onClick={onClose} aria-label="Close quick view" className="absolute top-3 right-3 z-10 p-2 bg-smoke/80"><X size={20} /></button>
        <div className="relative aspect-[4/5] md:aspect-auto md:min-h-[480px] bg-stone/10"><Img src={p.images[0]} alt={p.name} sizes="(max-width:768px) 100vw, 450px" /></div>
        <div className="p-6 sm:p-9 flex flex-col gap-4">
          <p className="eyebrow">{p.category_name} · {p.quality}</p>
          <h2 className="font-serif text-3xl">{p.name}</h2>
          <p className="text-lg">{formatPKR(p.price)}</p>
          <StockBadge stock={p.stock} />
          <p className="text-sm text-stone leading-relaxed line-clamp-4">{p.description}</p>
          <div>
            <span className="label">Color: {color}</span>
            <div className="flex gap-2">
              {p.colors.map((c) => (
                <button key={c.name} aria-label={c.name} aria-pressed={color === c.name} onClick={() => setColor(c.name)}
                  className={`w-9 h-9 rounded-full border-2 ${color === c.name ? "border-bordeaux" : "border-stone/30"} p-0.5`}>
                  <span className="block w-full h-full rounded-full" style={{ background: c.hex }} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 mt-auto pt-2">
            <button disabled={p.stock < 1} onClick={() => { add(p, color); onClose(); }} className="btn btn-primary flex-1">{p.stock < 1 ? "Out of Stock" : "Add to Cart"}</button>
            <Link href={`/product/${p.slug}`} className="btn btn-outline-dark flex-1" onClick={onClose}>Full Details</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
