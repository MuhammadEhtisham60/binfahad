"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { useDialog } from "@/components/ui/DialogProvider";
import {
  API_BASE, useApproveReturnMutation, useCreateExpenseMutation, useCreateReturnMutation,
  useCreateRoleMutation, useCreateStaffUserMutation, useGetAuditLogsQuery, useGetCustomersQuery,
  useGetExpensesQuery, useGetNotificationsQuery, useGetOrdersQuery, useGetPaymentsQuery,
  useGetReturnsQuery, useGetRolesQuery, useGetStaffUsersQuery, useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation, useUpdateStaffUserMutation,
} from "@/store/api";

export function PaymentsView() {
  const { data } = useGetPaymentsQuery();
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Payment Transactions</h1>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Reference</th><th>Order</th><th>Gateway</th><th>Status</th><th>Date</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{t.reference_no}</td><td>{t.order_no || "Direct Sale"}</td><td className="uppercase">{t.gateway}</td>
                <td className="uppercase">{t.status}</td><td>{new Date(t.created_at).toLocaleString()}</td><td className="p-3 text-right font-medium">{formatPKR(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReturnsView() {
  const { data } = useGetReturnsQuery();
  const { data: orders } = useGetOrdersQuery();
  const [createRet, { isLoading }] = useCreateReturnMutation();
  const [approve] = useApproveReturnMutation();
  const [f, setF] = useState({ order: "", return_type: "return", reason: "customer_request", restock_condition: "resellable", refund_amount: 0, notes: "" });
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Returns &amp; Exchanges</h1>
      <form onSubmit={async (e) => { e.preventDefault(); const o = (orders?.results || []).find((x) => x.id === Number(f.order)); await createRet({ ...f, order: o?.id || null, customer: o?.customer || null, refund_amount: Number(f.refund_amount || 0), items: (o?.items || []).map((it) => ({ product: it.product, quantity: it.quantity })) }).unwrap(); setF({ order: "", return_type: "return", reason: "customer_request", restock_condition: "resellable", refund_amount: 0, notes: "" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-5 gap-3 items-end text-xs">
        <div><label className="label">Order</label><select required className="field !py-2 bg-white" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })}><option value="">Select order…</option>{(orders?.results || []).map((o) => <option key={o.id} value={o.id}>{o.order_no} ({o.customer_name})</option>)}</select></div>
        <div><label className="label">Type</label><select className="field !py-2 bg-white" value={f.return_type} onChange={(e) => setF({ ...f, return_type: e.target.value })}><option value="return">Return</option><option value="exchange">Exchange</option></select></div>
        <div><label className="label">Stock Condition</label><select className="field !py-2 bg-white" value={f.restock_condition} onChange={(e) => setF({ ...f, restock_condition: e.target.value })}><option value="resellable">Resellable (Restock)</option><option value="damaged">Damaged (No Restock)</option></select></div>
        <div><label className="label">Refund (PKR)</label><input type="number" className="field !py-2" value={f.refund_amount} onChange={(e) => setF({ ...f, refund_amount: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Log Return</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Ref</th><th>Order</th><th>Type</th><th>Condition</th><th>Refund</th><th>Status</th><th className="p-3 text-right">Action</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{r.reference_no}</td><td>{r.order_no || "—"}</td><td className="uppercase">{r.return_type}</td>
                <td>{r.restock_condition}</td><td>{formatPKR(r.refund_amount)}</td><td className="uppercase">{r.status}</td>
                <td className="p-3 text-right">{r.status === "pending" && <button onClick={() => approve(r.id)} className="underline text-bordeaux font-medium">Approve</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ExpensesView() {
  const { data } = useGetExpensesQuery();
  const [createExp, { isLoading }] = useCreateExpenseMutation();
  const [f, setF] = useState({ category: "Operations", title: "", amount: "", payment_method: "cash", notes: "" });
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Business Expenses</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await createExp({ ...f, amount: Number(f.amount) }).unwrap(); setF({ category: "Operations", title: "", amount: "", payment_method: "cash", notes: "" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-4 gap-3 items-end text-xs">
        <div><label className="label">Category</label><input className="field !py-2" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
        <div><label className="label">Title *</label><input required className="field !py-2" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div><label className="label">Amount (PKR) *</label><input required type="number" min={1} className="field !py-2" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Add Expense</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Ref</th><th>Date</th><th>Category</th><th>Title</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{e.reference_no}</td><td>{e.expense_date}</td><td>{e.category}</td><td>{e.title}</td><td className="p-3 text-right font-medium">{formatPKR(e.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReportsView() {
  const dialog = useDialog();
  async function download(type, format) {
    const auth = JSON.parse(localStorage.getItem("fa_erp_auth") || "{}");
    const r = await fetch(`${API_BASE}/reports/export/?type=${type}&file_format=${format}`, {
      headers: auth.access ? { authorization: `Bearer ${auth.access}` } : {},
    });
    if (!r.ok) return dialog.alert({ title: "Export Failed", message: "Report export failed or your role does not have permission.", tone: "danger" });
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fa-fabrics-${type}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }
  const REPORTS = [
    ["sales", "Sales Report", "Daily, monthly, website, WhatsApp & POS sales breakdown."],
    ["purchases", "Purchase Report", "Supplier-wise purchases, paid amounts & balances."],
    ["inventory", "Inventory & Valuation Report", "Current stock, reserved units & weighted-average valuation."],
    ["financial", "Financial & Profit Report", "Revenue, COGS, Gross Profit, Expenses, Net Profit & outstanding dues."],
  ];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Business Reports &amp; Exports</h1>
      <div className="grid sm:grid-cols-2 gap-5">
        {REPORTS.map(([key, title, desc]) => (
          <div key={key} className="bg-white border border-stone/20 p-6 space-y-4">
            <div><h2 className="font-serif text-2xl">{title}</h2><p className="text-xs text-stone mt-1">{desc}</p></div>
            <div className="flex gap-3">
              <button onClick={() => download(key, "xlsx")} className="btn btn-primary !py-2 !px-4 text-xs"><Download size={14} /> Export Excel</button>
              <button onClick={() => download(key, "pdf")} className="btn btn-outline-dark !py-2 !px-4 text-xs"><Download size={14} /> Export PDF</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsView() {
  const { data = [] } = useGetNotificationsQuery();
  const [markOne] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="font-serif text-3xl">Notifications</h1>
        <button onClick={() => markAll()} className="btn btn-outline-dark !py-2 !px-4 text-xs">Mark All Read</button>
      </div>
      <div className="space-y-2">
        {!data.length && <p className="text-xs text-stone bg-white p-8 border text-center">No notifications yet.</p>}
        {data.map((n) => (
          <div key={n.id} className={`bg-white border p-4 flex justify-between items-start gap-4 text-xs ${n.is_read ? "border-stone/15 opacity-70" : "border-bordeaux/40"}`}>
            <div><p className="font-semibold">{n.title}</p><p className="text-stone mt-0.5">{n.message}</p></div>
            {!n.is_read && <button onClick={() => markOne(n.id)} className="underline text-bordeaux shrink-0">Mark Read</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function UsersRolesView() {
  const { data: roles = [] } = useGetRolesQuery();
  const { data: usersData } = useGetStaffUsersQuery();
  const { data: logsData } = useGetAuditLogsQuery();
  const [createUser, { isLoading }] = useCreateStaffUserMutation();
  const [updateUser] = useUpdateStaffUserMutation();
  const [createRole] = useCreateRoleMutation();
  const [u, setU] = useState({ full_name: "", email: "", phone: "", password: "", role: "" });
  const [r, setR] = useState({ name: "", slug: "", permissions: "dashboard.view,orders.view" });
  const users = usersData?.results || [];
  const logs = logsData?.results || [];

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl">User Management, Roles &amp; Audit Logs</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={async (e) => { e.preventDefault(); await createUser({ ...u, role: u.role ? Number(u.role) : null, is_staff_member: true }).unwrap(); setU({ full_name: "", email: "", phone: "", password: "", role: "" }); }}
          className="bg-white border border-stone/20 p-5 space-y-3 text-xs">
          <h2 className="font-serif text-xl">Create Staff Account</h2>
          <input required placeholder="Full Name" className="field !py-2" value={u.full_name} onChange={(e) => setU({ ...u, full_name: e.target.value })} />
          <input required type="email" placeholder="Email" className="field !py-2" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} />
          <input required type="password" minLength={6} placeholder="Password (6+ chars)" className="field !py-2" value={u.password} onChange={(e) => setU({ ...u, password: e.target.value })} />
          <select required className="field !py-2 bg-white" value={u.role} onChange={(e) => setU({ ...u, role: e.target.value })}><option value="">Assign Role…</option>{roles.map((rl) => <option key={rl.id} value={rl.id}>{rl.name}</option>)}</select>
          <button disabled={isLoading} className="btn btn-primary !py-2 text-xs">Create Staff User</button>
        </form>

        <form onSubmit={async (e) => { e.preventDefault(); await createRole({ name: r.name, slug: r.slug || r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), permissions: r.permissions.split(",").map((x) => x.trim()).filter(Boolean) }).unwrap(); setR({ name: "", slug: "", permissions: "dashboard.view,orders.view" }); }}
          className="bg-white border border-stone/20 p-5 space-y-3 text-xs">
          <h2 className="font-serif text-xl">Create Custom Role</h2>
          <input required placeholder="Role Name (e.g. Showroom Cashier)" className="field !py-2" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />
          <input placeholder="Permissions (comma-separated: sales.*,orders.view)" className="field !py-2" value={r.permissions} onChange={(e) => setR({ ...r, permissions: e.target.value })} />
          <button className="btn btn-outline-dark !py-2 text-xs">Create Role</button>
        </form>
      </div>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Staff Member</th><th>Email</th><th>Role</th><th>Status</th><th className="p-3 text-right">Toggle</th></tr></thead>
          <tbody>
            {users.map((s) => (
              <tr key={s.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{s.full_name}</td><td>{s.email}</td><td>{s.role_name || (s.is_superuser ? "Super Admin" : "—")}</td>
                <td>{s.is_active ? "Active" : "Deactivated"}</td>
                <td className="p-3 text-right">
                  {!s.is_superuser && <button onClick={() => updateUser({ id: s.id, is_active: !s.is_active })} className="underline text-bordeaux">{s.is_active ? "Deactivate" : "Activate"}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <div className="p-4 border-b border-stone/15"><h2 className="font-serif text-xl">Recent Activity Audit Logs</h2></div>
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Time</th><th>Actor</th><th>Module</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>
            {logs.slice(0, 20).map((l) => (
              <tr key={l.id} className="border-t border-stone/15"><td className="p-3 text-stone">{new Date(l.created_at).toLocaleString()}</td><td>{l.actor_email || "System"}</td><td>{l.module}</td><td>{l.action}</td><td>{l.target_type} #{l.target_id}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomersErpView() {
  const [q, setQ] = useState("");
  const { data } = useGetCustomersQuery(q);
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <h1 className="font-serif text-3xl">Customers ({data?.count ?? rows.length})</h1>
        <input placeholder="Search name, phone, city…" className="field !py-2 !min-h-0 text-xs w-64" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Name</th><th>Phone / WhatsApp</th><th>City</th><th>Orders</th><th className="p-3 text-right">Balance</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{c.full_name}<p className="text-stone">{c.email}</p></td><td>{c.phone}</td><td>{c.city}</td><td>{c.order_count}</td><td className="p-3 text-right font-medium">{formatPKR(c.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsErpView() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-serif text-3xl">ERP &amp; Integration Settings</h1>
      <div className="bg-white border border-stone/20 p-6 space-y-4 text-xs">
        <div><p className="label">Django API Endpoint</p><p className="font-mono text-ink">{API_BASE}</p></div>
        <div><p className="label">WhatsApp Cloud API Webhook</p><p className="font-mono text-ink">{API_BASE}/whatsapp/webhook/</p><p className="text-stone mt-1">Configure <code>WHATSAPP_VERIFY_TOKEN</code> and <code>WHATSAPP_APP_SECRET</code> in <code>backend/.env</code>.</p></div>
        <div><p className="label">Payment Gateway Webhook</p><p className="font-mono text-ink">{API_BASE}/payments/webhook/&lt;gateway&gt;/</p><p className="text-stone mt-1">Supports Safepay, PayFast Pakistan, and JazzCash via <code>PAYMENT_GATEWAY</code> in <code>backend/.env</code>.</p></div>
        <div><p className="label">PostgreSQL &amp; AWS S3</p><p className="text-stone">Switch <code>DB_ENGINE=postgres</code> and <code>USE_S3=True</code> in <code>backend/.env</code> for production deployment.</p></div>
      </div>
    </div>
  );
}
