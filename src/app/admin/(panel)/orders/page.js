import Link from "next/link";
import { getOrders } from "@/lib/repo";
import { formatPKR, formatDate } from "@/lib/format";
import { site } from "@/config/site";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminOrdersPage({ searchParams }) {
  const sp = await searchParams;
  const filter = sp.status || "";
  const orders = getOrders(filter || undefined);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-4xl">Orders</h1>
          <p className="text-sm text-stone mt-1">{orders.length} {filter ? filter : "total"} orders</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders" className={`px-3 py-1.5 text-xs uppercase tracking-widest border ${!filter ? "bg-ink text-smoke border-ink" : "border-taupe/50 hover:border-ink"}`}>All</Link>
          {site.statuses.map((s) => (
            <Link key={s} href={`/admin/orders?status=${s}`}
              className={`px-3 py-1.5 text-xs uppercase tracking-widest border ${filter === s ? "bg-bordeaux text-smoke border-bordeaux" : "border-taupe/50 hover:border-bordeaux"}`}>
              {s}
            </Link>
          ))}
        </div>
      </div>

      <div className="bg-white border border-taupe/40 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-stone bg-stone/5">
            <tr>
              <th className="p-4">Order No</th>
              <th>Customer</th>
              <th>City</th>
              <th>Date</th>
              <th>Total</th>
              <th>Status</th>
              <th className="p-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-stone">No orders found.</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-taupe/30 hover:bg-stone/5">
                <td className="p-4 font-medium"><Link href={`/admin/orders/${o.id}`} className="underline hover:text-bordeaux">{o.order_no}</Link></td>
                <td>
                  <p>{o.customer_name}</p>
                  <p className="text-xs text-stone">{o.customer_phone}</p>
                </td>
                <td>{o.city}</td>
                <td className="text-stone">{formatDate(o.created_at)}</td>
                <td className="font-medium">{formatPKR(o.total)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td className="p-4 text-right"><Link href={`/admin/orders/${o.id}`} className="text-xs uppercase tracking-widest underline hover:text-bordeaux">Manage</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
