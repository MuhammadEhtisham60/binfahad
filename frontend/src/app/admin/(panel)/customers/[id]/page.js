import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCustomer } from "@/lib/repo";
import { formatPKR, formatDate } from "@/lib/format";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminCustomerDetailPage({ params }) {
  const { id } = await params;
  const c = getCustomer(Number(id));
  if (!c) notFound();

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link href="/admin/customers" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-stone hover:text-bordeaux mb-2">
          <ArrowLeft size={14} /> Back to Customers
        </Link>
        <h1 className="font-serif text-4xl">{c.name}</h1>
        <p className="text-sm text-stone mt-1">Customer since {formatDate(c.created_at)}</p>
      </div>

      <div className="bg-white border border-taupe/40 p-6 grid sm:grid-cols-2 gap-4 text-sm">
        <div><p className="label !mb-1">Phone</p><p>{c.phone}</p></div>
        <div><p className="label !mb-1">WhatsApp</p><p>{c.whatsapp || "—"}</p></div>
        <div className="sm:col-span-2"><p className="label !mb-1">Latest Delivery Address</p><p>{c.address}, {c.city} {c.postal}</p></div>
      </div>

      <div>
        <h2 className="font-serif text-2xl mb-4">Order History ({c.orders.length})</h2>
        <div className="bg-white border border-taupe/40 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-widest text-stone bg-stone/5">
              <tr><th className="p-4">Order No</th><th>Date</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {c.orders.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-stone">No orders yet.</td></tr>}
              {c.orders.map((o) => (
                <tr key={o.id} className="border-t border-taupe/30">
                  <td className="p-4"><Link href={`/admin/orders/${o.id}`} className="underline hover:text-bordeaux font-medium">{o.order_no}</Link></td>
                  <td className="text-stone">{formatDate(o.created_at)}</td>
                  <td className="font-medium">{formatPKR(o.total)}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
