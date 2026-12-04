import Link from "next/link";
import { getStats } from "@/lib/repo";
import { formatPKR, formatDate } from "@/lib/format";
import StatusBadge from "@/components/admin/StatusBadge";

export default function Dashboard() {
  const s = getStats();
  const cards = [["Total Products", s.products], ["Total Orders", s.orders], ["Pending Orders", s.pending], ["Completed Orders", s.completed], ["Total Sales (Delivered)", formatPKR(s.sales)], ["Customers", s.customers]];
  return (
    <div>
      <h1 className="font-serif text-4xl mb-8">Dashboard</h1>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-12">
        {cards.map(([l, v]) => (
          <div key={l} className="bg-white border border-taupe/40 p-6"><p className="label">{l}</p><p className="font-serif text-4xl">{v}</p></div>
        ))}
      </div>
      <div className="flex justify-between items-end mb-4"><h2 className="font-serif text-2xl">Recent Orders</h2><Link href="/admin/orders" className="text-sm underline">View all</Link></div>
      <div className="bg-white border border-taupe/40 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-stone bg-stone/5"><tr><th className="p-4">Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {s.recent.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-stone">No orders yet.</td></tr>}
            {s.recent.map((o) => (
              <tr key={o.id} className="border-t border-taupe/30"><td className="p-4"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.order_no}</Link></td><td>{o.customer_name}</td><td>{formatDate(o.created_at)}</td><td>{formatPKR(o.total)}</td><td><StatusBadge status={o.status} /></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
