"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, ShoppingBag } from "lucide-react";
import Img from "@/components/ui/Img";
import { useCart } from "@/context/CartContext";
import { formatPKR } from "@/lib/format";
import QuickView from "./QuickView";

export function ColorDots({ colors, size = 14 }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Available colors: ${colors.map((c) => c.name).join(", ")}`}>
      {colors.map((c) => (
        <span key={c.name} title={c.name} className="rounded-full border border-stone/40" style={{ background: c.hex, width: size, height: size }} />
      ))}
    </div>
  );
}

export function StockBadge({ stock }) {
  if (stock < 1) return <span className="text-[0.68rem] uppercase tracking-widest text-stone/70">Out of stock</span>;
  if (stock <= 5) return <span className="text-[0.68rem] uppercase tracking-widest text-bordeaux">Only {stock} left</span>;
  return <span className="text-[0.68rem] uppercase tracking-widest text-stone">In stock</span>;
}

export default function ProductCard({ product: p }) {
  const { add } = useCart();
  const [qv, setQv] = useState(false);
  const out = p.stock < 1;
  return (
    <article className="group">
      <div className="relative aspect-[4/5] bg-stone/10 img-zoom">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <Img src={p.images[0]} alt={p.name} sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" />
        </Link>
        {p.compare_price > p.price && <span className="absolute top-3 left-3 bg-bordeaux text-smoke text-[0.62rem] tracking-widest uppercase px-2.5 py-1">Sale</span>}
        {out && <span className="absolute top-3 right-3 bg-ink/80 text-smoke text-[0.62rem] tracking-widest uppercase px-2.5 py-1">Sold out</span>}
        <div className="absolute inset-x-0 bottom-0 flex translate-y-0 lg:translate-y-full lg:group-hover:translate-y-0 lg:group-focus-within:translate-y-0 transition-transform duration-500">
          <button onClick={() => setQv(true)} className="flex-1 bg-ink/90 text-smoke text-[0.68rem] tracking-[0.18em] uppercase py-3.5 flex items-center justify-center gap-2 hover:bg-ink min-h-[44px]">
            <Eye size={14} /> Quick View
          </button>
          <button disabled={out} onClick={() => add(p, p.colors[0]?.name)} className="flex-1 bg-bordeaux text-smoke text-[0.68rem] tracking-[0.18em] uppercase py-3.5 flex items-center justify-center gap-2 hover:bg-bordeaux-light disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]">
            <ShoppingBag size={14} /> {out ? "Sold Out" : "Add"}
          </button>
        </div>
      </div>
      <div className="pt-4 space-y-1.5">
        <p className="text-[0.66rem] tracking-[0.25em] uppercase text-taupe">{p.quality}</p>
        <h3 className="font-serif text-xl leading-tight"><Link href={`/product/${p.slug}`} className="hover:text-bordeaux transition-colors">{p.name}</Link></h3>
        <div className="flex items-baseline gap-3">
          <span className="text-sm font-medium">{formatPKR(p.price)}</span>
          {p.compare_price > p.price && <span className="text-xs line-through text-stone/60">{formatPKR(p.compare_price)}</span>}
        </div>
        <div className="flex items-center justify-between pt-1">
          <ColorDots colors={p.colors} />
          <StockBadge stock={p.stock} />
        </div>
      </div>
      {qv && <QuickView product={p} onClose={() => setQv(false)} />}
    </article>
  );
}
