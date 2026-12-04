import Link from "next/link";
import { getCustomers } from "@/lib/repo";
import { formatPKR, formatDate } from "@/lib/format";

export default function AdminCustomersPage() {
  const customers = getCustomers();
  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-4xl">Customers</h1>
        <p className="text-sm text-stone mt-1">{customers.length} registered customers</p>
      </div>

      <div className="bg-white border border-taupe/40 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-stone bg-stone/5">
            <tr>
              <th className="p-4">Name</th>
              <th>Phone / WhatsApp</th>
              <th>City</th>
              <th>Orders</th>
              <th>Total Spent</th>
              <th>Joined</th>
              <th className="p-4 text-right">History</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-stone">No customers yet. Customers appear automatically when orders are placed.</td></tr>
            )}
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-taupe/30 hover:bg-stone/5">
                <td className="p-4 font-medium"><Link href={`/admin/customers/${c.id}`} className="underline hover:text-bordeaux">{c.name}</Link></td>
                <td>
                  <p>{c.phone}</p>
                  {c.whatsapp && c.whatsapp !== c.phone && <p className="text-xs text-stone">WA: {c.whatsapp}</p>}
                </td>
                <td>{c.city}</td>
                <td>{c.order_count}</td>
                <td className="font-medium">{formatPKR(c.spent)}</td>
                <td className="text-stone">{formatDate(c.created_at)}</td>
                <td className="p-4 text-right"><Link href={`/admin/customers/${c.id}`} className="text-xs uppercase tracking-widest underline hover:text-bordeaux">View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
