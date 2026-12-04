"use client";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import Img from "@/components/ui/Img";
import { useCart } from "@/context/CartContext";
import { formatPKR } from "@/lib/format";
import { site } from "@/config/site";

export function OrderTotals({ subtotal, delivery, total }) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{formatPKR(subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd>{delivery === 0 ? "Free" : formatPKR(delivery)}</dd></div>
      <div className="flex justify-between border-t border-taupe/50 pt-4 text-lg font-medium"><dt>Total</dt><dd>{formatPKR(total)}</dd></div>
    </dl>
  );
}

export default function CartView() {
  const { items, ready, subtotal, delivery, total, setQty, remove } = useCart();

  if (!ready) return <div className="skeleton h-72" aria-busy="true" />;
  if (!items.length)
    return (
      <div className="text-center py-24 border border-dashed border-taupe/50">
        <h2 className="font-serif text-4xl">Your bag is empty</h2>
        <p className="text-stone mt-3 mb-8">Discover our premium unstitched fabrics.</p>
        <Link href="/shop" className="btn btn-primary">Start Shopping</Link>
      </div>
    );

  return (
    <div className="grid lg:grid-cols-[1.6fr_1fr] gap-12 lg:gap-16">
      <ul className="divide-y divide-taupe/40 border-y border-taupe/40">
        {items.map((i) => (
          <li key={i.lid} className="flex gap-4 sm:gap-6 py-6">
            <Link href={`/product/${i.slug}`} className="relative w-24 sm:w-32 aspect-[4/5] shrink-0 bg-stone/10"><Img src={i.image} alt={i.name} sizes="128px" /></Link>
            <div className="flex-1 flex flex-col">
              <div className="flex justify-between gap-4">
                <div>
                  <Link href={`/product/${i.slug}`} className="font-serif text-xl sm:text-2xl hover:text-bordeaux">{i.name}</Link>
                  <p className="text-xs text-stone mt-1">{i.quality}{i.color && ` · ${i.color}`}</p>
                  <p className="text-sm mt-2">{formatPKR(i.price)}</p>
                </div>
                <button onClick={() => remove(i.lid)} aria-label={`Remove ${i.name}`} className="p-2 h-fit text-stone hover:text-bordeaux"><Trash2 size={18} /></button>
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <div className="inline-flex items-center border border-stone/40">
                  <button aria-label="Decrease quantity" onClick={() => setQty(i.lid, i.qty - 1)} disabled={i.qty <= 1} className="w-10 h-10 grid place-items-center disabled:opacity-40"><Minus size={14} /></button>
                  <span className="w-10 text-center text-sm">{i.qty}</span>
                  <button aria-label="Increase quantity" onClick={() => setQty(i.lid, i.qty + 1)} disabled={i.qty >= i.stock} className="w-10 h-10 grid place-items-center disabled:opacity-40"><Plus size={14} /></button>
                </div>
                <p className="font-medium">{formatPKR(i.price * i.qty)}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="bg-ink text-smoke p-8 self-start lg:sticky lg:top-28 [&_dt]:text-smoke/70">
        <h2 className="font-serif text-3xl mb-6">Order Summary</h2>
        <OrderTotals subtotal={subtotal} delivery={delivery} total={total} />
        {delivery > 0 && <p className="text-xs text-taupe mt-4">Free delivery on orders above {formatPKR(site.delivery.freeAbove)}.</p>}
        <Link href="/checkout" className="btn btn-primary w-full mt-6">Proceed to Checkout</Link>
        <Link href="/shop" className="block text-center text-xs tracking-widest uppercase text-taupe mt-4 link-underline w-fit mx-auto">Continue Shopping</Link>
      </aside>
    </div>
  );
}
