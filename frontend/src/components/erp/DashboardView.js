"use client";
import Link from "next/link";
import { useGetDashboardQuery } from "@/store/api";
import { formatPKR } from "@/lib/format";

function MiniBarChart({ title, data, labelKey, valueKey, color = "#49111c" }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));
  return (
    <div className="bg-white border border-stone/20 p-5">
      <h3 className="font-serif text-xl mb-4">{title}</h3>
      {!data.length ? (
        <p className="text-xs text-stone py-8 text-center">No data recorded yet.</p>
      ) : (
        <div className="space-y-2.5">
          {data.map((d, i) => {
            const val = Number(d[valueKey] || 0);
            const pct = Math.max(4, Math.round((val / max) * 100));
            return (
              <div key={i} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="truncate pr-2 font-medium">{d[labelKey]}</span>
                  <span className="text-stone shrink-0">{formatPKR(val)}</span>
                </div>
                <div className="h-2 bg-stone/10 overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DashboardView() {
  const { data, isLoading, isError } = useGetDashboardQuery();

  if (isLoading) return <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-28" />)}</div>;
  if (isError || !data) return <div className="p-6 bg-red-50 border border-red-200 text-red-900 text-sm">Could not load dashboard metrics. Ensure the Django ERP backend is running at port 8000.</div>;

  const k = data.kpis;
  const cards = [
    ["Total Revenue", formatPKR(k.total_revenue), "Orders + Direct Sales"],
    ["Gross Profit", formatPKR(k.gross_profit), `COGS: ${formatPKR(k.total_cogs)}`],
    ["Operating Expenses", formatPKR(k.total_expenses), "Approved business expenses"],
    ["Net Profit / Loss", formatPKR(k.net_profit), "Gross Profit - Expenses"],
    ["Cash in Hand", formatPKR(k.cash_in_hand || 0), "Active cash accounts"],
    ["Bank Balance", formatPKR(k.bank_balance || 0), "Active bank accounts"],
    ["Customer Receivables", formatPKR(k.customer_receivables || 0), `${k.total_customers} customers`],
    ["Supplier Payables", formatPKR(k.supplier_payables || 0), `Purchases: ${formatPKR(k.total_purchases)}`],
    ["Total Inventory Value", formatPKR(k.total_stock_value), `${k.total_products} products (${k.low_stock_products} low)`],
    ["Pending Orders", k.pending_orders, `${k.confirmed_orders} confirmed`],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">ERP Dashboard</h1>
          <p className="text-xs text-stone">Live synchronized metrics from PostgreSQL / Django ERP</p>
        </div>
        <div className="flex gap-2">
          <Link href="/erp/purchases" className="btn btn-outline-dark !py-2 !px-4 text-xs">+ New Purchase</Link>
          <Link href="/erp/sales" className="btn btn-primary !py-2 !px-4 text-xs">+ Direct Sale</Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(([label, val, sub]) => (
          <div key={label} className="bg-white border border-stone/20 p-5">
            <p className="text-[0.65rem] uppercase tracking-widest text-stone">{label}</p>
            <p className="font-serif text-3xl mt-1.5 text-ink">{val}</p>
            <p className="text-xs text-stone/80 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <MiniBarChart title="Monthly Sales Trend" data={data.charts.monthly_sales} labelKey="month" valueKey="sales" color="#49111c" />
        <MiniBarChart title="Monthly Purchases" data={data.charts.monthly_purchases} labelKey="month" valueKey="purchases" color="#5e503f" />
        <MiniBarChart title="Bestselling Products" data={data.charts.bestsellers} labelKey="name" valueKey="revenue" color="#0a0908" />
        <MiniBarChart title="Collection-wise Sales" data={data.charts.collection_sales} labelKey="collection" valueKey="revenue" color="#a9927d" />
        <MiniBarChart title="Expense Breakdown" data={data.charts.expense_breakdown || []} labelKey="category" valueKey="amount" color="#62192a" />
      </div>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <div className="p-4 border-b border-stone/15 flex justify-between items-center">
          <h2 className="font-serif text-xl">Recent Orders</h2>
          <Link href="/erp/orders" className="text-xs uppercase tracking-widest text-bordeaux underline">View All Orders</Link>
        </div>
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-stone uppercase tracking-wider text-left">
            <tr><th className="p-3">Order No</th><th>Source</th><th>Customer</th><th>Payment</th><th>Status</th><th className="p-3 text-right">Total</th></tr>
          </thead>
          <tbody>
            {!data.recent_orders.length && <tr><td colSpan={6} className="p-8 text-center text-stone">No orders recorded yet.</td></tr>}
            {data.recent_orders.map((o) => (
              <tr key={o.id} className="border-t border-stone/15 hover:bg-stone/5">
                <td className="p-3 font-medium">{o.order_no}</td>
                <td className="uppercase">{o.source}</td>
                <td>{o.customer_name}</td>
                <td>{o.payment_method.toUpperCase()} · {o.payment_status}</td>
                <td><span className="px-2 py-0.5 bg-ink text-smoke uppercase text-[0.62rem]">{o.status}</span></td>
                <td className="p-3 text-right font-medium">{formatPKR(o.total_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
