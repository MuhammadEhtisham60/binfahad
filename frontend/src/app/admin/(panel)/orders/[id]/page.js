import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { getOrder } from "@/lib/repo";
import { formatPKR, formatDate } from "@/lib/format";
import StatusBadge from "@/components/admin/StatusBadge";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";

export default async function AdminOrderDetailPage({ params }) {
  const { id } = await params;
  const o = getOrder(Number(id));
  if (!o) notFound();

  const waNum = String(o.customer_whatsapp || o.customer_phone || "").replace(/[^\d]/g, "").replace(/^0/, "92");
  const waHref = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(`Hello ${o.customer_name}, regarding your BinFahad Fabric's order ${o.order_no}:`)}` : null;

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link href="/admin/orders" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-stone hover:text-bordeaux mb-2">
          <ArrowLeft size={14} /> Back to Orders
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="font-serif text-4xl">Order {o.order_no}</h1>
          <StatusBadge status={o.status} />
        </div>
        <p className="text-sm text-stone mt-1">Placed on {formatDate(o.created_at)}</p>
      </div>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8">
        <div className="bg-white border border-taupe/40 p-6 space-y-6">
          <h2 className="font-serif text-2xl">Ordered Items</h2>
          <div className="divide-y divide-taupe/30">
            {o.items.map((it) => (
              <div key={it.id} className="py-4 flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-base">{it.name}</p>
                  <p className="text-xs text-stone">{it.quality}{it.color && ` · Color: ${it.color}`}</p>
                  <p className="text-xs text-stone mt-1">Qty {it.qty} × {formatPKR(it.price)}</p>
                </div>
                <p className="font-medium">{formatPKR(it.qty * it.price)}</p>
              </div>
            ))}
          </div>
          <dl className="border-t border-taupe/40 pt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{formatPKR(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd>{o.delivery === 0 ? "Free" : formatPKR(o.delivery)}</dd></div>
            <div className="flex justify-between text-lg font-medium border-t border-taupe/30 pt-3"><dt>Grand Total</dt><dd>{formatPKR(o.total)}</dd></div>
          </dl>
          {o.notes && (
            <div className="bg-stone/5 border border-taupe/30 p-4 text-sm">
              <p className="label !mb-1">Customer Notes</p>
              <p className="text-stone whitespace-pre-line">{o.notes}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-taupe/40 p-6">
            <OrderStatusSelect orderId={o.id} current={o.status} />
          </div>

          <div className="bg-white border border-taupe/40 p-6 space-y-3 text-sm">
            <h2 className="font-serif text-2xl">Customer Details</h2>
            <p><span className="text-stone">Name:</span> <Link href={`/admin/customers/${o.customer_id}`} className="underline hover:text-bordeaux font-medium">{o.customer_name}</Link></p>
            <p><span className="text-stone">Phone:</span> {o.customer_phone}</p>
            <p><span className="text-stone">WhatsApp:</span> {o.customer_whatsapp}</p>
            <p><span className="text-stone">Address:</span> {o.address}, {o.city} {o.postal}</p>
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer"
                className="btn w-full mt-4 border border-bordeaux text-bordeaux hover:bg-bordeaux hover:text-smoke">
                <MessageCircle size={16} /> Message Customer on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
