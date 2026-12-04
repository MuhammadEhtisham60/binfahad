"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Minus, Plus } from "lucide-react";
import Img from "@/components/ui/Img";
import { useCart } from "@/context/CartContext";
import { formatPKR } from "@/lib/format";
import { productInquiryLink } from "@/lib/whatsapp";
import { StockBadge } from "./ProductCard";

export default function ProductDetail({ product: p }) {
  const { add } = useCart();
  const router = useRouter();
  const [img, setImg] = useState(0);
  const [color, setColor] = useState(p.colors[0]?.name || "");
  const [qty, setQty] = useState(1);
  const out = p.stock < 1;
  const images = p.images.length ? p.images : [""];

  const specs = [["SKU", p.sku], ["Category", p.category_name], ["Quality", p.quality], ["Composition", p.composition], ["Fabric Length", p.length]].filter(([, v]) => v);

  return (
    <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-20">
      <div className="grid sm:grid-cols-[88px_1fr] gap-4 self-start lg:sticky lg:top-28">
        <div className="order-2 sm:order-1 flex sm:flex-col gap-3 overflow-x-auto sm:overflow-visible">
          {images.map((src, i) => (
            <button key={i} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} aria-current={img === i}
              className={`relative w-20 aspect-[4/5] shrink-0 border ${img === i ? "border-bordeaux" : "border-transparent opacity-70 hover:opacity-100"} transition`}>
              <Img src={src} alt="" sizes="88px" />
            </button>
          ))}
        </div>
        <div className="order-1 sm:order-2 relative aspect-[4/5] bg-stone/10 img-zoom group cursor-zoom-in">
          <Img src={images[img]} alt={p.name} priority sizes="(max-width:1024px) 100vw, 55vw" className="group-hover:scale-110 transition-transform duration-[1.2s]" />
        </div>
      </div>

      <div>
        <p className="eyebrow mb-3">{p.category_name} · {p.quality}</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-tight">{p.name}</h1>
        <div className="flex items-baseline gap-4 mt-5">
          <span className="text-2xl">{formatPKR(p.price)}</span>
          {p.compare_price > p.price && <span className="line-through text-stone/60">{formatPKR(p.compare_price)}</span>}
        </div>
        <div className="mt-2"><StockBadge stock={p.stock} /></div>
        {p.demo && <p className="mt-3 text-xs text-stone/70">Demo product – sample listing.</p>}
        <p className="mt-6 text-stone leading-relaxed whitespace-pre-line">{p.description}</p>

        {p.colors.length > 0 && (
          <div className="mt-8">
            <span className="label">Color: <span className="text-ink normal-case tracking-normal">{color}</span></span>
            <div className="flex gap-3 flex-wrap">
              {p.colors.map((c) => (
                <button key={c.name} onClick={() => setColor(c.name)} aria-label={c.name} aria-pressed={color === c.name} title={c.name}
                  className={`w-11 h-11 rounded-full border-2 p-1 transition ${color === c.name ? "border-bordeaux" : "border-stone/30 hover:border-taupe"}`}>
                  <span className="block w-full h-full rounded-full border border-stone/20" style={{ background: c.hex }} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8">
          <span className="label">Quantity (suits)</span>
          <div className="inline-flex items-center border border-stone/40">
            <button aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-12 h-12 grid place-items-center hover:bg-stone/10"><Minus size={16} /></button>
            <span className="w-12 text-center" aria-live="polite">{qty}</span>
            <button aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(p.stock || 1, q + 1))} disabled={qty >= p.stock} className="w-12 h-12 grid place-items-center hover:bg-stone/10 disabled:opacity-40"><Plus size={16} /></button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mt-8">
          <button disabled={out} onClick={() => add(p, color, qty)} className="btn btn-primary">{out ? "Out of Stock" : "Add to Cart"}</button>
          <button disabled={out} onClick={() => { add(p, color, qty); router.push("/checkout"); }} className="btn btn-outline-dark">Buy Now</button>
        </div>
        <a href={productInquiryLink(p, color)} target="_blank" rel="noopener noreferrer" className="btn mt-3 w-full border border-[#25D366] text-[#128C7E] hover:bg-[#25D366] hover:text-white">
          <MessageCircle size={16} /> WhatsApp Order Inquiry
        </a>

        <dl className="mt-10 border-t border-taupe/40">
          {specs.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3.5 border-b border-taupe/40 text-sm">
              <dt className="text-stone uppercase tracking-widest text-[0.7rem]">{k}</dt><dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
