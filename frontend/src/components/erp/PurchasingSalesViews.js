"use client";
import { useState } from "react";
import { Printer } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { useDialog } from "@/components/ui/DialogProvider";
import {
  useConvertWhatsAppToOrderMutation, useCreateDirectSaleMutation, useCreatePurchaseMutation,
  useCreatePurchasePaymentMutation, useCreateSupplierMutation, useCreateWhatsAppEntryMutation,
  useGetCustomersQuery, useGetDirectSalesQuery, useGetFinancialAccountsQuery, useGetOrdersQuery, useGetProductsQuery,
  useGetPurchasePaymentsQuery, useGetPurchasesQuery, useGetSuppliersQuery, useGetWhatsAppInboxQuery,
  useReversePurchaseMutation, useUpdateOrderPaymentMutation, useUpdateOrderStatusMutation,
} from "@/store/api";

export function SuppliersView() {
  const { data } = useGetSuppliersQuery();
  const [createSup, { isLoading }] = useCreateSupplierMutation();
  const [f, setF] = useState({ name: "", business_name: "", contact_person: "", phone: "", whatsapp: "", city: "", opening_balance: 0 });
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Suppliers ({rows.length})</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await createSup(f).unwrap(); setF({ name: "", business_name: "", contact_person: "", phone: "", whatsapp: "", city: "", opening_balance: 0 }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-4 gap-3 items-end text-xs">
        <div><label className="label">Supplier Name *</label><input required className="field !py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Business Name</label><input className="field !py-2" value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} /></div>
        <div><label className="label">Phone *</label><input required className="field !py-2" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div><label className="label">City</label><input className="field !py-2" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Add Supplier</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Supplier</th><th>Business</th><th>Phone</th><th>City</th><th className="p-3 text-right">Outstanding Balance</th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{s.name}</td><td>{s.business_name || "—"}</td><td>{s.phone}</td><td>{s.city}</td>
                <td className="p-3 text-right font-semibold text-bordeaux">{formatPKR(s.current_balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PurchasesView() {
  const dialog = useDialog();
  const { data } = useGetPurchasesQuery();
  const { data: sups } = useGetSuppliersQuery();
  const { data: prods } = useGetProductsQuery({ include_inactive: "1" });
  const { data: accounts = [] } = useGetFinancialAccountsQuery();
  const [createPur, { isLoading }] = useCreatePurchaseMutation();
  const [reversePur] = useReversePurchaseMutation();
  const [f, setF] = useState({ supplier: "", payment_method: "credit", payment_account: "", paid_amount: 0, discount: 0, additional_charges: 0, notes: "" });
  const [lines, setLines] = useState([{ product: "", quantity: 10, purchase_rate: 2500, color_name: "" }]);
  const [msg, setMsg] = useState("");
  const rows = data?.results || [];
  const suppliers = sups?.results || [];
  const products = prods?.results || [];

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    try {
      const res = await createPur({
        ...f,
        supplier: Number(f.supplier),
        payment_account: f.payment_account ? Number(f.payment_account) : null,
        items: lines.filter((l) => l.product).map((l) => ({ product: Number(l.product), quantity: Number(l.quantity), purchase_rate: Number(l.purchase_rate), color_name: l.color_name })),
      }).unwrap();
      setMsg(`Purchase ${res.purchase_no} posted! Inventory & supplier balance updated.`);
      setLines([{ product: "", quantity: 10, purchase_rate: 2500, color_name: "" }]);
    } catch (e2) {
      setMsg(e2?.data?.error || "Failed to post purchase");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Purchase Management</h1>
      <form onSubmit={submit} className="bg-white border border-stone/20 p-5 space-y-4 text-xs">
        <h2 className="font-serif text-xl">Record New Purchase Invoice</h2>
        <div className="grid sm:grid-cols-5 gap-3">
          <div><label className="label">Supplier *</label><select required className="field !py-2 bg-white" value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })}><option value="">Select…</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div><label className="label">Payment Method</label><select className="field !py-2 bg-white" value={f.payment_method} onChange={(e) => setF({ ...f, payment_method: e.target.value })}><option value="cash">Cash Purchase</option><option value="bank_transfer">Bank Transfer</option><option value="online">Online Payment</option><option value="credit">Credit / Pay Later</option><option value="partial">Partial Payment</option></select></div>
          <div><label className="label">Payment Account</label><select className="field !py-2 bg-white" value={f.payment_account} onChange={(e) => setF({ ...f, payment_account: e.target.value })}><option value="">Auto (Cash/Bank)</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatPKR(a.current_balance)})</option>)}</select></div>
          <div><label className="label">Paid Now (PKR)</label><input type="number" className="field !py-2" value={f.paid_amount} onChange={(e) => setF({ ...f, paid_amount: e.target.value })} /></div>
          <div><label className="label">Additional Charges</label><input type="number" className="field !py-2" value={f.additional_charges} onChange={(e) => setF({ ...f, additional_charges: e.target.value })} /></div>
        </div>
        <div className="space-y-2">
          {lines.map((l, i) => (
            <div key={i} className="grid sm:grid-cols-4 gap-2">
              <select required className="field !py-2 bg-white" value={l.product} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, product: e.target.value } : x))}>
                <option value="">Select product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
              <input type="number" min={1} placeholder="Qty" className="field !py-2" value={l.quantity} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, quantity: e.target.value } : x))} />
              <input type="number" min={0} placeholder="Purchase Rate" className="field !py-2" value={l.purchase_rate} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, purchase_rate: e.target.value } : x))} />
              <input placeholder="Color (optional)" className="field !py-2" value={l.color_name} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, color_name: e.target.value } : x))} />
            </div>
          ))}
          <button type="button" onClick={() => setLines([...lines, { product: "", quantity: 10, purchase_rate: 2500, color_name: "" }])} className="underline text-bordeaux">+ Add Another Product Line</button>
        </div>
        {msg && <p className="text-bordeaux font-medium">{msg}</p>}
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Post Purchase &amp; Update Stock</button>
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Purchase No</th><th>Supplier</th><th>Date</th><th>Total</th><th>Paid</th><th>Status</th><th className="p-3 text-right">Action</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{p.purchase_no}</td><td>{p.supplier_name}</td><td>{p.purchase_date}</td>
                <td>{formatPKR(p.total_amount)}</td><td>{formatPKR(p.paid_amount)} ({p.payment_status})</td>
                <td className="uppercase">{p.status}</td>
                <td className="p-3 text-right">
                  {p.status === "posted" && (
                    <button onClick={async () => { if (await dialog.confirm({ title: `Reverse ${p.purchase_no}`, message: `Reverse purchase invoice ${p.purchase_no}? Stock and supplier balance will be adjusted safely.`, confirmLabel: "Reverse Purchase" })) reversePur({ id: p.id, status: "cancelled", reason: "Admin reversal" }); }} className="underline text-bordeaux">Reverse</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PurchasePaymentsView() {
  const { data } = useGetPurchasePaymentsQuery();
  const { data: sups } = useGetSuppliersQuery();
  const { data: purs } = useGetPurchasesQuery();
  const [pay, { isLoading }] = useCreatePurchasePaymentMutation();
  const [f, setF] = useState({ supplier: "", purchase: "", amount: "", payment_method: "bank_transfer", notes: "" });
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Supplier Purchase Payments</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await pay({ ...f, supplier: Number(f.supplier), purchase: f.purchase ? Number(f.purchase) : null, amount: Number(f.amount) }).unwrap(); setF({ supplier: "", purchase: "", amount: "", payment_method: "bank_transfer", notes: "" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-5 gap-3 items-end text-xs">
        <div><label className="label">Supplier *</label><select required className="field !py-2 bg-white" value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })}><option value="">Select…</option>{(sups?.results || []).map((s) => <option key={s.id} value={s.id}>{s.name} (Due: {formatPKR(s.current_balance)})</option>)}</select></div>
        <div><label className="label">Purchase (optional)</label><select className="field !py-2 bg-white" value={f.purchase} onChange={(e) => setF({ ...f, purchase: e.target.value })}><option value="">General Account</option>{(purs?.results || []).map((p) => <option key={p.id} value={p.id}>{p.purchase_no}</option>)}</select></div>
        <div><label className="label">Amount (PKR) *</label><input required type="number" min={1} className="field !py-2" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label className="label">Method</label><select className="field !py-2 bg-white" value={f.payment_method} onChange={(e) => setF({ ...f, payment_method: e.target.value })}><option value="bank_transfer">Bank Transfer</option><option value="cash">Cash</option><option value="online">Online</option></select></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Record Payment</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Ref</th><th>Supplier</th><th>Purchase</th><th>Date</th><th>Method</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{p.reference_no}</td><td>{p.supplier_name}</td><td>{p.purchase_no || "—"}</td><td>{p.payment_date}</td><td className="uppercase">{p.payment_method}</td><td className="p-3 text-right font-medium">{formatPKR(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DirectSalesView() {
  const { data } = useGetDirectSalesQuery();
  const { data: prods } = useGetProductsQuery({ include_inactive: "1" });
  const { data: custs } = useGetCustomersQuery();
  const { data: accounts = [] } = useGetFinancialAccountsQuery();
  const [createSale, { isLoading }] = useCreateDirectSaleMutation();
  const [f, setF] = useState({ customer: "", customer_name: "Walk-in Customer", payment_method: "cash", payment_account: "", paid_amount: "", discount: 0, delivery_charges: 0, tax: 0, notes: "" });
  const [lines, setLines] = useState([{ product: "", quantity: 1, unit_price: "", color_name: "" }]);
  const [msg, setMsg] = useState("");
  const rows = data?.results || [];
  const products = prods?.results || [];

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    try {
      const res = await createSale({
        ...f,
        customer: f.customer ? Number(f.customer) : null,
        payment_account: f.payment_account ? Number(f.payment_account) : null,
        paid_amount: f.paid_amount === "" ? undefined : Number(f.paid_amount),
        items: lines.filter((l) => l.product).map((l) => ({ product: Number(l.product), quantity: Number(l.quantity), unit_price: l.unit_price ? Number(l.unit_price) : undefined, color_name: l.color_name })),
      }).unwrap();
      setMsg(`Sale Invoice ${res.invoice_no} posted! Profit: ${formatPKR(res.profit)}`);
      setLines([{ product: "", quantity: 1, unit_price: "", color_name: "" }]);
    } catch (e2) {
      setMsg(e2?.data?.error || "Sale failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Direct Sales (Shop POS)</h1>
      <form onSubmit={submit} className="bg-white border border-stone/20 p-5 space-y-4 text-xs">
        <div className="grid sm:grid-cols-5 gap-3">
          <div><label className="label">Customer</label><select className="field !py-2 bg-white" value={f.customer} onChange={(e) => setF({ ...f, customer: e.target.value })}><option value="">Walk-in Customer</option>{(custs?.results || []).map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>)}</select></div>
          <div><label className="label">Customer Name</label><input className="field !py-2" value={f.customer_name} onChange={(e) => setF({ ...f, customer_name: e.target.value })} /></div>
          <div><label className="label">Payment Account</label><select className="field !py-2 bg-white" value={f.payment_account} onChange={(e) => setF({ ...f, payment_account: e.target.value })}><option value="">Auto (Cash/Bank)</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatPKR(a.current_balance)})</option>)}</select></div>
          <div><label className="label">Received Now (blank = full)</label><input type="number" min={0} className="field !py-2" value={f.paid_amount} onChange={(e) => setF({ ...f, paid_amount: e.target.value })} /></div>
          <div><label className="label">Discount (PKR)</label><input type="number" className="field !py-2" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></div>
        </div>
        {lines.map((l, i) => (
          <div key={i} className="grid sm:grid-cols-4 gap-2">
            <select required className="field !py-2 bg-white" value={l.product} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, product: e.target.value } : x))}>
              <option value="">Select product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name} (Avail: {p.available_qty})</option>)}
            </select>
            <input type="number" min={1} className="field !py-2" value={l.quantity} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, quantity: e.target.value } : x))} />
            <input type="number" placeholder="Custom price (optional)" className="field !py-2" value={l.unit_price} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, unit_price: e.target.value } : x))} />
            <input placeholder="Color" className="field !py-2" value={l.color_name} onChange={(e) => setLines(lines.map((x, idx) => idx === i ? { ...x, color_name: e.target.value } : x))} />
          </div>
        ))}
        {msg && <p className="text-bordeaux font-medium">{msg}</p>}
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Post Sale &amp; Deduct Stock</button>
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Profit</th><th>Payment</th><th className="p-3 text-right">Print</th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{s.invoice_no}</td><td>{s.customer_name}</td><td>{s.sale_date}</td>
                <td>{formatPKR(s.total_amount)}</td><td className="text-green-700 font-medium">{formatPKR(s.profit)}</td><td className="uppercase">{s.payment_method} · {s.payment_status}</td>
                <td className="p-3 text-right"><button onClick={() => window.print()} className="text-stone hover:text-bordeaux"><Printer size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function OrdersErpView() {
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const { data, isFetching, refetch } = useGetOrdersQuery({ source, status });
  const [updStatus] = useUpdateOrderStatusMutation();
  const [updPay] = useUpdateOrderPaymentMutation();
  const rows = data?.results || [];
  const STATUSES = ["pending", "confirmed", "processing", "packed", "dispatched", "delivered", "cancelled", "returned"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl">Centralized Orders ({data?.count ?? rows.length})</h1>
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => refetch()} className="btn btn-outline-dark !py-2 !px-3 !min-h-0 text-xs">{isFetching ? "Refreshing…" : "Refresh"}</button>
          <select className="field !py-2 !min-h-0 bg-white" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">All Sources</option><option value="website">Website</option><option value="whatsapp">WhatsApp</option><option value="manual">Manual</option>
          </select>
          <select className="field !py-2 !min-h-0 bg-white" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone">
            <tr><th className="p-3">Order No</th><th>Source</th><th>Customer</th><th>Total</th><th>Payment</th><th>Order Status</th><th className="p-3 text-right">Stock</th></tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{o.order_no}<p className="text-[0.65rem] text-stone">{new Date(o.created_at).toLocaleDateString()}</p></td>
                <td className="uppercase">{o.source}</td>
                <td>{o.customer_name}<p className="text-[0.65rem] text-stone">{o.phone} · {o.city}</p></td>
                <td className="font-medium">{formatPKR(o.total_amount)}</td>
                <td>
                  <select className="border border-stone/30 px-1.5 py-1 bg-white uppercase text-[0.65rem]" value={o.payment_status}
                    onChange={(e) => updPay({ id: o.id, payment_status: e.target.value })}>
                    {["pending", "paid", "partial", "failed", "refunded"].map((ps) => <option key={ps} value={ps}>{ps}</option>)}
                  </select>
                </td>
                <td>
                  <select className="border border-stone/30 px-1.5 py-1 bg-white uppercase text-[0.65rem]" value={o.status}
                    onChange={(e) => updStatus({ id: o.id, status: e.target.value })}>
                    {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </td>
                <td className="p-3 text-right text-[0.65rem] uppercase text-stone">
                  {o.stock_deducted ? "Deducted" : o.stock_reserved ? "Reserved" : "Open"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WhatsAppInboxView() {
  const { data } = useGetWhatsAppInboxQuery();
  const { data: prods } = useGetProductsQuery({ include_inactive: "1" });
  const [createMsg] = useCreateWhatsAppEntryMutation();
  const [convert] = useConvertWhatsAppToOrderMutation();
  const [f, setF] = useState({ customer_name: "", phone: "", message_body: "" });
  const [prodId, setProdId] = useState("");
  const rows = data?.results || [];
  const products = prods?.results || [];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">WhatsApp Orders &amp; Inbox</h1>
      <p className="text-xs text-stone">Incoming WhatsApp Cloud API messages appear here automatically. Staff can also log manual WhatsApp inquiries and convert them into confirmed ERP orders.</p>
      <form onSubmit={async (e) => { e.preventDefault(); await createMsg({ ...f, status: "manual_review" }).unwrap(); setF({ customer_name: "", phone: "", message_body: "" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-4 gap-3 items-end text-xs">
        <div><label className="label">Customer Name *</label><input required className="field !py-2" value={f.customer_name} onChange={(e) => setF({ ...f, customer_name: e.target.value })} /></div>
        <div><label className="label">WhatsApp Phone *</label><input required className="field !py-2" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div><label className="label">Message / Order Details *</label><input required className="field !py-2" value={f.message_body} onChange={(e) => setF({ ...f, message_body: e.target.value })} /></div>
        <button className="btn btn-primary !py-2.5 text-xs">Log WhatsApp Inquiry</button>
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Customer</th><th>Message</th><th>Status</th><th>Linked Order</th><th className="p-3 text-right">Convert</th></tr></thead>
          <tbody>
            {!rows.length && <tr><td colSpan={5} className="p-8 text-center text-stone">No WhatsApp messages yet.</td></tr>}
            {rows.map((m) => (
              <tr key={m.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{m.customer_name}<p className="text-stone">{m.phone}</p></td>
                <td className="max-w-md">{m.message_body}</td>
                <td className="uppercase">{m.status}</td>
                <td>{m.linked_order_no || "—"}</td>
                <td className="p-3 text-right">
                  {!m.linked_order && (
                    <div className="inline-flex gap-1.5 items-center">
                      <select className="border border-stone/30 px-1.5 py-1 bg-white" value={prodId} onChange={(e) => setProdId(e.target.value)}>
                        <option value="">Pick product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <button onClick={() => prodId && convert({ id: m.id, items: [{ product: Number(prodId), quantity: 1 }] })} className="underline text-bordeaux font-medium">Create Order</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
