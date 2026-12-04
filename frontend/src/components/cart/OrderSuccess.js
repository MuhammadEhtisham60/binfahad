"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, MessageCircle } from "lucide-react";
import { buildOrderMessage, waLink } from "@/lib/whatsapp";
import { formatPKR } from "@/lib/format";
import { OrderTotals } from "@/components/cart/CartView";

export default function OrderSuccess() {
  const [order, setOrder] = useState(undefined);
  useEffect(() => {
    try { setOrder(JSON.parse(localStorage.getItem("fa-last-order") || "null")); } catch { setOrder(null); }
  }, []);

  if (order === undefined) return <div className="skeleton h-72" aria-busy="true" />;
  if (!order)
    return (
      <div className="text-center py-24">
        <h2 className="font-serif text-4xl">No recent order found</h2>
        <Link href="/shop" className="btn btn-primary mt-8">Continue Shopping</Link>
      </div>
    );

  const method = order.paymentMethod || "cod";
  const isWhatsApp = method === "whatsapp";
  const isCard = method === "card";
  const href = waLink(buildOrderMessage(order));

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-16">
      <div>
        <p className="eyebrow mb-3">Order {order.orderNo}</p>

        {isWhatsApp ? (
          <>
            <h1 className="font-serif text-5xl lg:text-6xl leading-tight">One last step</h1>
            <div className="mt-8 border border-bordeaux/60 bg-bordeaux/5 p-6">
              <p className="font-medium text-bordeaux">Your WhatsApp order is not yet confirmed.</p>
              <p className="text-stone mt-2 leading-relaxed">
                We have saved your order details. To submit it, tap the button below and <strong>send the pre-filled message to us on WhatsApp</strong>. Opening WhatsApp alone does not confirm your order — our team will confirm it once we receive your message.
              </p>
            </div>
            <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-8 w-full sm:w-auto">
              <MessageCircle size={16} /> Confirm Order on WhatsApp
            </a>
            <p className="text-xs text-stone mt-4">If WhatsApp does not open, message us at +923431790676 quoting order {order.orderNo}. This summary stays available on this device.</p>
          </>
        ) : isCard ? (
          <>
            <h1 className="font-serif text-5xl lg:text-6xl leading-tight">Order Placed</h1>
            <div className="mt-8 border border-taupe/60 bg-white p-6 space-y-2">
              <p className="font-medium text-ink flex items-center gap-2"><CreditCard size={18} className="text-bordeaux" /> Online Card Payment Initiated</p>
              <p className="text-stone leading-relaxed text-sm">
                Your order <strong>{order.orderNo}</strong> has been created and is awaiting secure payment verification from our payment gateway{order.gateway ? ` (${order.gateway.toUpperCase()})` : ""}. Once verified, your order status will update automatically.
              </p>
              {order.gatewayRef && <p className="text-xs text-stone pt-1">Transaction Reference: <strong>{order.gatewayRef}</strong></p>}
            </div>
            <div className="flex flex-wrap gap-4 mt-8">
              <Link href="/account" className="btn btn-primary">Track Order</Link>
              <Link href="/shop" className="btn btn-outline-dark">Continue Shopping</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="font-serif text-5xl lg:text-6xl leading-tight">Thank You</h1>
            <div className="mt-8 border border-taupe/60 bg-white p-6 space-y-2">
              <p className="font-medium text-ink flex items-center gap-2"><CheckCircle2 size={18} className="text-bordeaux" /> Cash on Delivery Order Received</p>
              <p className="text-stone leading-relaxed text-sm">
                Your order <strong>{order.orderNo}</strong> has been received and sent directly to our fulfillment team. Payment will be collected in cash upon delivery.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 mt-8">
              <Link href="/account" className="btn btn-primary">View My Orders</Link>
              <Link href="/shop" className="btn btn-outline-dark">Continue Shopping</Link>
            </div>
          </>
        )}

        {isWhatsApp && (
          <Link href="/shop" className="inline-block mt-10 text-xs tracking-widest uppercase link-underline">Continue Shopping</Link>
        )}
      </div>

      <aside className="bg-ink text-smoke p-8 self-start [&_dt]:text-smoke/70">
        <h2 className="font-serif text-3xl mb-6">Order Summary</h2>
        <ul className="divide-y divide-taupe/20 mb-6 text-sm">
          {order.items.map((i, n) => (
            <li key={n} className="py-3 flex justify-between gap-4">
              <div><p className="font-serif text-lg">{i.name}</p><p className="text-smoke/60 text-xs">{i.quality}{i.color && ` · ${i.color}`} · Qty {i.qty}</p></div>
              <p>{formatPKR(i.price * i.qty)}</p>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={order.subtotal} delivery={order.delivery} total={order.total} />
        <div className="mt-6 pt-6 border-t border-taupe/20 text-sm text-smoke/70 leading-relaxed">
          <p className="text-taupe uppercase tracking-widest text-xs mb-2">Payment Method</p>
          <p className="uppercase mb-4">{method === "cod" ? "Cash on Delivery (COD)" : method === "card" ? "Online Card Payment" : "WhatsApp Order"}</p>
          <p className="text-taupe uppercase tracking-widest text-xs mb-2">Deliver to</p>
          <p>{order.customer.name}</p><p>{order.customer.address}, {order.customer.city}</p><p>{order.customer.whatsapp}</p>
        </div>
      </aside>
    </div>
  );
}
