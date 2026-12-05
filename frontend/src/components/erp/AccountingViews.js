"use client";
import { useState } from "react";
import { ArrowRightLeft, Landmark, Printer, Trash2, Wallet } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { useDialog } from "@/components/ui/DialogProvider";
import {
  useApproveOperatingExpenseMutation, useCreateAccountTransferMutation,
  useCreateExpenseCategoryMutation, useCreateFinancialAccountMutation,
  useCreateOperatingExpenseMutation, useDeleteOperatingExpenseMutation,
  useGetAccountLedgerQuery, useGetAccountTransfersQuery, useGetExpenseCategoriesQuery,
  useGetFinancialAccountsQuery, useGetOperatingExpensesQuery, useGetProfitLossQuery,
  useRecordExpensePaymentMutation,
} from "@/store/api";

export function ProfitLossView() {
  const [period, setPeriod] = useState("month");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const { data, isFetching } = useGetProfitLossQuery({ period, start, end });

  const PERIODS = [
    ["today", "Today"], ["week", "This Week"], ["month", "This Month"],
    ["prev_month", "Previous Month"], ["year", "This Year"], ["custom", "Custom"],
  ];

  const net = data?.net_profit ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Profit &amp; Loss Statement</h1>
          <p className="text-xs text-stone">
            {data ? `Reporting period: ${data.period.start} to ${data.period.end}` : "Weighted-average COGS & approved operating expenses"}
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn btn-outline-dark !py-2 !px-4 text-xs"><Printer size={14} /> Print Statement</button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setPeriod(id)}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${period === id ? "bg-bordeaux text-smoke border-bordeaux" : "bg-white border-stone/25 hover:border-ink"}`}>
            {label}
          </button>
        ))}
        {period === "custom" && (
          <div className="flex items-center gap-2 ml-2">
            <input type="date" className="field !py-1.5 !min-h-0 text-xs !w-auto bg-white" value={start} onChange={(e) => setStart(e.target.value)} />
            <span className="text-xs text-stone">to</span>
            <input type="date" className="field !py-1.5 !min-h-0 text-xs !w-auto bg-white" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        )}
      </div>

      {isFetching && !data ? (
        <div className="skeleton h-64" />
      ) : data && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-stone/20 p-5">
              <p className="label">Net Sales Revenue</p>
              <p className="font-serif text-3xl">{formatPKR(data.income.net_sales)}</p>
              <p className="text-xs text-stone mt-1">Gross: {formatPKR(data.income.gross_sales)}</p>
            </div>
            <div className="bg-white border border-stone/20 p-5">
              <p className="label">Cost of Goods Sold (COGS)</p>
              <p className="font-serif text-3xl">{formatPKR(data.cogs)}</p>
              <p className="text-xs text-stone mt-1">Weighted-average inventory cost</p>
            </div>
            <div className="bg-white border border-stone/20 p-5">
              <p className="label">Gross Profit</p>
              <p className="font-serif text-3xl text-ink">{formatPKR(data.gross_profit)}</p>
              <p className="text-xs text-stone mt-1">Margin: {data.gross_margin_pct}%</p>
            </div>
            <div className={`border p-5 ${net >= 0 ? "bg-ink text-smoke border-ink" : "bg-red-950 text-smoke border-red-900"}`}>
              <p className="text-[0.65rem] uppercase tracking-widest text-taupe">{net >= 0 ? "Net Profit" : "Net Loss"}</p>
              <p className="font-serif text-3xl mt-1">{formatPKR(net)}</p>
              <p className="text-xs text-taupe mt-1">Net Margin: {data.net_margin_pct}%</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-stone/20 p-6 space-y-3 text-sm">
              <h2 className="font-serif text-2xl border-b border-stone/15 pb-3">Income &amp; Cost Breakdown</h2>
              <div className="flex justify-between"><span className="text-stone">Direct Shop Sales</span><span>{formatPKR(data.income.direct_sales)}</span></div>
              <div className="flex justify-between"><span className="text-stone">Website Direct Sales</span><span>{formatPKR(data.income.website_sales)}</span></div>
              <div className="flex justify-between"><span className="text-stone">WhatsApp Sales</span><span>{formatPKR(data.income.whatsapp_sales)}</span></div>
              <div className="flex justify-between"><span className="text-stone">Other Channel Sales</span><span>{formatPKR(data.income.other_sales)}</span></div>
              <div className="flex justify-between text-red-700"><span>Less: Discounts</span><span>- {formatPKR(data.income.discounts)}</span></div>
              <div className="flex justify-between text-red-700"><span>Less: Sales Returns</span><span>- {formatPKR(data.income.sales_returns)}</span></div>
              <div className="flex justify-between font-semibold border-t border-stone/20 pt-2"><span>Net Sales</span><span>{formatPKR(data.income.net_sales)}</span></div>
              <div className="flex justify-between text-stone"><span>Less: Cost of Goods Sold (COGS)</span><span>- {formatPKR(data.cogs)}</span></div>
              <div className="flex justify-between font-semibold border-t border-stone/20 pt-2"><span>Gross Profit</span><span>{formatPKR(data.gross_profit)}</span></div>
              <div className="flex justify-between text-red-700"><span>Less: Operating Expenses</span><span>- {formatPKR(data.operating_expenses.total)}</span></div>
              <div className="flex justify-between text-lg font-bold border-t border-ink pt-3"><span>{net >= 0 ? "Net Profit" : "Net Loss"}</span><span>{formatPKR(net)}</span></div>
            </div>

            <div className="space-y-6">
              <div className="bg-white border border-stone/20 p-6">
                <h2 className="font-serif text-2xl border-b border-stone/15 pb-3 mb-4">Operating Expenses by Category</h2>
                {!data.operating_expenses.breakdown.length ? (
                  <p className="text-xs text-stone py-6 text-center">No approved operating expenses in this period.</p>
                ) : (
                  <div className="space-y-3 text-xs">
                    {data.operating_expenses.breakdown.map((e) => (
                      <div key={e.category} className="flex justify-between">
                        <span>{e.category}</span>
                        <span className="font-medium">{formatPKR(e.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-stone/20 p-6 space-y-2.5 text-xs">
                <h2 className="font-serif text-2xl border-b border-stone/15 pb-3 mb-2">Financial Position Snapshot</h2>
                <div className="flex justify-between"><span className="text-stone">Cash in Hand</span><span className="font-medium">{formatPKR(data.position.cash_in_hand)}</span></div>
                <div className="flex justify-between"><span className="text-stone">Bank Balances</span><span className="font-medium">{formatPKR(data.position.bank_balance)}</span></div>
                <div className="flex justify-between"><span className="text-stone">Inventory Asset (Unsold Stock)</span><span className="font-medium">{formatPKR(data.position.inventory_value)}</span></div>
                <div className="flex justify-between"><span className="text-stone">Customer Receivables</span><span className="font-medium text-green-700">{formatPKR(data.position.customer_receivables)}</span></div>
                <div className="flex justify-between"><span className="text-stone">Supplier Payables</span><span className="font-medium text-bordeaux">{formatPKR(data.position.supplier_payables)}</span></div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function AccountsView() {
  const { data: accounts = [] } = useGetFinancialAccountsQuery();
  const [createAcc, { isLoading }] = useCreateFinancialAccountMutation();
  const [selectedId, setSelectedId] = useState(null);
  const [f, setF] = useState({ name: "", account_type: "cash", bank_name: "", account_number: "", opening_balance: "0", description: "" });
  const { data: ledgerData } = useGetAccountLedgerQuery({ id: selectedId }, { skip: !selectedId });

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Financial Accounts &amp; Ledgers</h1>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {accounts.map((a) => (
          <button key={a.id} type="button" onClick={() => setSelectedId(a.id)}
            className={`text-left bg-white border p-5 transition ${selectedId === a.id ? "border-bordeaux ring-1 ring-bordeaux" : "border-stone/20 hover:border-ink"}`}>
            <div className="flex items-center justify-between text-stone">
              <span className="text-[0.65rem] uppercase tracking-widest">{a.account_type.replace("_", " ")}</span>
              {a.account_type === "bank" ? <Landmark size={16} /> : <Wallet size={16} />}
            </div>
            <p className="font-serif text-xl mt-1">{a.name}</p>
            <p className="font-serif text-2xl text-bordeaux mt-2">{formatPKR(a.current_balance)}</p>
            <p className="text-[0.65rem] text-stone mt-1">Opening: {formatPKR(a.opening_balance)}</p>
          </button>
        ))}
      </div>

      <form onSubmit={async (e) => { e.preventDefault(); await createAcc({ ...f, opening_balance: Number(f.opening_balance || 0) }).unwrap(); setF({ name: "", account_type: "cash", bank_name: "", account_number: "", opening_balance: "0", description: "" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-5 gap-3 items-end text-xs">
        <div><label className="label">Account Name *</label><input required placeholder="e.g. Meezan Bank" className="field !py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Type</label><select className="field !py-2 bg-white" value={f.account_type} onChange={(e) => setF({ ...f, account_type: e.target.value })}><option value="cash">Cash in Hand</option><option value="bank">Bank Account</option><option value="mobile_wallet">Mobile Wallet</option><option value="other">Other</option></select></div>
        <div><label className="label">Bank / Provider</label><input className="field !py-2" value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} /></div>
        <div><label className="label">Opening Balance (PKR)</label><input type="number" step="0.01" className="field !py-2" value={f.opening_balance} onChange={(e) => setF({ ...f, opening_balance: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Add Account</button>
      </form>

      {ledgerData && (
        <div className="bg-white border border-stone/20 overflow-x-auto">
          <div className="p-4 border-b border-stone/15 flex flex-wrap justify-between items-center gap-2">
            <div>
              <h2 className="font-serif text-2xl">{ledgerData.account.name} — Account Ledger</h2>
              <p className="text-xs text-stone">
                Opening: {formatPKR(ledgerData.account.opening_balance)} · Received: {formatPKR(ledgerData.account.total_received)} · Paid: {formatPKR(ledgerData.account.total_paid)} · Balance: <strong>{formatPKR(ledgerData.account.current_balance)}</strong>
              </p>
            </div>
            <button type="button" onClick={() => window.print()} className="btn btn-outline-dark !py-1.5 !px-3 text-xs"><Printer size={13} /> Print Ledger</button>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-stone/5 text-left uppercase text-stone">
              <tr><th className="p-3">Date</th><th>Tx No</th><th>Type</th><th>Description</th><th>Ref</th><th>Money In</th><th>Money Out</th><th className="p-3 text-right">Balance</th></tr>
            </thead>
            <tbody>
              {!ledgerData.transactions.length && <tr><td colSpan={8} className="p-8 text-center text-stone">No transactions recorded on this account yet.</td></tr>}
              {ledgerData.transactions.map((t) => (
                <tr key={t.id} className="border-t border-stone/15">
                  <td className="p-3 whitespace-nowrap">{t.transaction_date}</td>
                  <td>{t.transaction_no}</td>
                  <td className="uppercase">{t.transaction_type.replace("_", " ")}</td>
                  <td>{t.description}</td>
                  <td className="text-stone">{t.reference_no || "—"}</td>
                  <td className="text-green-700 font-medium">{t.direction === "in" ? formatPKR(t.amount) : "—"}</td>
                  <td className="text-red-700 font-medium">{t.direction === "out" ? formatPKR(t.amount) : "—"}</td>
                  <td className="p-3 text-right font-semibold">{formatPKR(t.running_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AccountTransfersView() {
  const { data: accounts = [] } = useGetFinancialAccountsQuery();
  const { data } = useGetAccountTransfersQuery();
  const [transfer, { isLoading }] = useCreateAccountTransferMutation();
  const [f, setF] = useState({ from_account: "", to_account: "", amount: "", notes: "" });
  const [msg, setMsg] = useState("");
  const rows = data?.results || [];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Account Transfers (Cash ↔ Bank)</h1>
      <p className="text-xs text-stone">Transfers move funds between your accounts without affecting Profit &amp; Loss.</p>
      <form onSubmit={async (e) => {
        e.preventDefault(); setMsg("");
        try {
          await transfer({ from_account: Number(f.from_account), to_account: Number(f.to_account), amount: Number(f.amount), notes: f.notes }).unwrap();
          setF({ from_account: "", to_account: "", amount: "", notes: "" });
          setMsg("Transfer posted cleanly.");
        } catch (e2) { setMsg(e2?.data?.error || "Transfer failed."); }
      }} className="bg-white border border-stone/20 p-5 grid sm:grid-cols-5 gap-3 items-end text-xs">
        <div><label className="label">From Account *</label><select required className="field !py-2 bg-white" value={f.from_account} onChange={(e) => setF({ ...f, from_account: e.target.value })}><option value="">Select…</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatPKR(a.current_balance)})</option>)}</select></div>
        <div><label className="label">To Account *</label><select required className="field !py-2 bg-white" value={f.to_account} onChange={(e) => setF({ ...f, to_account: e.target.value })}><option value="">Select…</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatPKR(a.current_balance)})</option>)}</select></div>
        <div><label className="label">Amount (PKR) *</label><input required type="number" min={1} className="field !py-2" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label className="label">Notes</label><input className="field !py-2" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs"><ArrowRightLeft size={14} /> Transfer</button>
        {msg && <p className="sm:col-span-5 text-bordeaux font-medium">{msg}</p>}
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Ref</th><th>Date</th><th>From</th><th>To</th><th>Notes</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody>
            {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-stone">No transfers yet.</td></tr>}
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{t.reference_no}</td><td>{t.transfer_date}</td><td>{t.from_account_name}</td><td>{t.to_account_name}</td><td className="text-stone">{t.notes}</td><td className="p-3 text-right font-semibold">{formatPKR(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function OperatingExpensesView() {
  const dialog = useDialog();
  const { data: cats = [] } = useGetExpenseCategoriesQuery();
  const { data: accounts = [] } = useGetFinancialAccountsQuery();
  const { data } = useGetOperatingExpensesQuery();
  const [createCat] = useCreateExpenseCategoryMutation();
  const [createExp, { isLoading }] = useCreateOperatingExpenseMutation();
  const [approveExp] = useApproveOperatingExpenseMutation();
  const [payExp] = useRecordExpensePaymentMutation();
  const [delExp] = useDeleteOperatingExpenseMutation();

  const [newCat, setNewCat] = useState("");
  const [f, setF] = useState({ category: "", title: "", amount: "", paid_amount: "", payment_account: "", payment_method: "cash", status: "approved", reference_no: "", notes: "" });
  const rows = data?.results || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl">Operating Expenses</h1>
        <form onSubmit={async (e) => { e.preventDefault(); if (!newCat.trim()) return; await createCat({ name: newCat.trim() }).unwrap(); setNewCat(""); }} className="flex gap-2">
          <input placeholder="New expense category…" className="field !py-1.5 !min-h-0 text-xs w-48 bg-white" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button className="btn btn-outline-dark !py-1.5 !px-3 !min-h-0 text-xs">+ Category</button>
        </form>
      </div>

      <form onSubmit={async (e) => {
        e.preventDefault();
        await createExp({
          ...f, category: Number(f.category), amount: Number(f.amount),
          paid_amount: f.paid_amount === "" ? Number(f.amount) : Number(f.paid_amount),
          payment_account: f.payment_account ? Number(f.payment_account) : null,
        }).unwrap();
        setF({ category: "", title: "", amount: "", paid_amount: "", payment_account: "", payment_method: "cash", status: "approved", reference_no: "", notes: "" });
      }} className="bg-white border border-stone/20 p-5 grid sm:grid-cols-4 gap-3 items-end text-xs">
        <div><label className="label">Category *</label><select required className="field !py-2 bg-white" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label">Expense Title *</label><input required placeholder="e.g. Shop Electricity Bill" className="field !py-2" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div><label className="label">Total Amount (PKR) *</label><input required type="number" min={1} className="field !py-2" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label className="label">Paid Now (leave blank = full)</label><input type="number" min={0} className="field !py-2" value={f.paid_amount} onChange={(e) => setF({ ...f, paid_amount: e.target.value })} /></div>
        <div><label className="label">Payment Account</label><select className="field !py-2 bg-white" value={f.payment_account} onChange={(e) => setF({ ...f, payment_account: e.target.value })}><option value="">Auto (Cash/Bank)</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatPKR(a.current_balance)})</option>)}</select></div>
        <div><label className="label">Method</label><select className="field !py-2 bg-white" value={f.payment_method} onChange={(e) => setF({ ...f, payment_method: e.target.value })}><option value="cash">Cash</option><option value="bank_transfer">Bank Transfer</option><option value="online">Online</option><option value="other">Other</option></select></div>
        <div><label className="label">Status</label><select className="field !py-2 bg-white" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="approved">Approved</option><option value="draft">Draft</option></select></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Save Expense</button>
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone">
            <tr><th className="p-3">Expense No</th><th>Date</th><th>Category</th><th>Title</th><th>Account</th><th>Amount / Paid</th><th>Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {!rows.length && <tr><td colSpan={8} className="p-8 text-center text-stone">No operating expenses recorded yet.</td></tr>}
            {rows.map((e) => (
              <tr key={e.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{e.expense_no}</td><td>{e.expense_date}</td><td>{e.category_name}</td>
                <td>{e.title}</td><td>{e.account_name || "—"}</td>
                <td>{formatPKR(e.amount)} <span className="text-stone">(Paid: {formatPKR(e.paid_amount)})</span></td>
                <td className="uppercase">{e.status} · {e.payment_status}</td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                  {e.status === "draft" && <button onClick={() => approveExp(e.id)} className="underline text-bordeaux">Approve</button>}
                  {e.status === "approved" && Number(e.balance_due) > 0 && (
                    <button onClick={() => payExp({ id: e.id, amount: Number(e.balance_due) })} className="underline text-green-700">Pay Due ({formatPKR(e.balance_due)})</button>
                  )}
                  {e.status === "draft" && Number(e.paid_amount) === 0 && (
                    <button onClick={async () => { if (await dialog.confirm({ title: `Delete ${e.expense_no}`, message: "Delete this draft expense?", confirmLabel: "Delete" })) delExp(e.id); }} className="text-stone hover:text-bordeaux"><Trash2 size={14} className="inline" /></button>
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
