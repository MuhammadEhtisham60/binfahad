"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { useDialog } from "@/components/ui/DialogProvider";
import {
  useCreateCategoryMutation, useCreateCollectionMutation, useCreateProductMutation,
  useCreateStockAdjustmentMutation, useDeleteCategoryMutation, useDeleteCollectionMutation,
  useDeleteProductMutation, useGetCategoriesQuery, useGetCollectionsQuery, useGetColorsQuery,
  useGetInventorySummaryQuery, useGetProductsQuery, useGetStockLedgerQuery,
} from "@/store/api";

export function CollectionsView() {
  const dialog = useDialog();
  const { data = [] } = useGetCollectionsQuery();
  const [createCol, { isLoading }] = useCreateCollectionMutation();
  const [delCol] = useDeleteCollectionMutation();
  const [f, setF] = useState({ name: "", description: "", image_url: "/images/hero/signature-packaging.jpg" });
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Collections ({data.length})</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await createCol(f).unwrap(); setF({ name: "", description: "", image_url: "/images/hero/signature-packaging.jpg" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-3 gap-3 items-end">
        <div><label className="label">Collection Name *</label><input required className="field !py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Description</label><input className="field !py-2" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5">Add Collection</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Name</th><th>Slug</th><th>Products</th><th>Description</th><th className="p-3 text-right">Action</th></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{c.name}</td><td className="text-stone">{c.slug}</td><td>{c.product_count}</td><td className="max-w-md truncate">{c.description}</td>
                <td className="p-3 text-right"><button onClick={async () => { if (await dialog.confirm({ title: `Delete ${c.name}`, message: `Are you sure you want to delete the "${c.name}" collection?`, confirmLabel: "Delete" })) delCol(c.id); }} className="text-stone hover:text-bordeaux"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CategoriesView() {
  const dialog = useDialog();
  const { data = [] } = useGetCategoriesQuery();
  const [createCat, { isLoading }] = useCreateCategoryMutation();
  const [delCat] = useDeleteCategoryMutation();
  const [f, setF] = useState({ name: "", description: "", image_url: "/images/categories/cotton-white.jpg" });
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Fabric Categories ({data.length})</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await createCat(f).unwrap(); setF({ name: "", description: "", image_url: "/images/categories/cotton-white.jpg" }); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-3 gap-3 items-end">
        <div><label className="label">Category / Fabric Type *</label><input required className="field !py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Description</label><input className="field !py-2" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5">Add Category</button>
      </form>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone"><tr><th className="p-3">Name</th><th>Slug</th><th>Products</th><th className="p-3 text-right">Action</th></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="border-t border-stone/15">
                <td className="p-3 font-medium">{c.name}</td><td className="text-stone">{c.slug}</td><td>{c.product_count}</td>
                <td className="p-3 text-right"><button onClick={async () => { if (await dialog.confirm({ title: `Delete ${c.name}`, message: `Are you sure you want to delete the "${c.name}" category?`, confirmLabel: "Delete" })) delCat(c.id); }} className="text-stone hover:text-bordeaux"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProductsErpView() {
  const dialog = useDialog();
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fabricName, setFabricName] = useState("");
  const { data } = useGetProductsQuery({ search: q, category: categoryFilter, variety: fabricName });
  const { data: cols = [] } = useGetCollectionsQuery();
  const { data: cats = [] } = useGetCategoriesQuery();
  const { data: colors = [] } = useGetColorsQuery();
  const [createProd, { isLoading }] = useCreateProductMutation();
  const [delProd] = useDeleteProductMutation();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState({
    name: "", sku: "", collection: "", category: "", variety: "", quality: "", composition: "",
    length: "4.5 meters", purchase_price: "", sale_price: "", discount_price: "", wholesale_price: "",
    stock_qty: 0, min_stock_alert: 5, image_url: "/images/categories/boski.jpg", color_ids: [],
    is_featured: false, is_bestseller: false, is_new_arrival: true,
  });

  const rows = data?.results || [];

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      await createProd({
        ...f,
        collection: f.collection ? Number(f.collection) : null,
        category: f.category ? Number(f.category) : null,
        purchase_price: Number(f.purchase_price || 0),
        sale_price: Number(f.sale_price),
        discount_price: f.discount_price ? Number(f.discount_price) : null,
        wholesale_price: f.wholesale_price ? Number(f.wholesale_price) : null,
        stock_qty: Number(f.stock_qty || 0),
        min_stock_alert: Number(f.min_stock_alert || 5),
        image_urls: f.image_url ? [f.image_url] : [],
      }).unwrap();
      setOpen(false);
    } catch (e2) {
      setErr(JSON.stringify(e2?.data || "Could not create product"));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl">Products ({data?.count ?? rows.length})</h1>
        <button onClick={() => setOpen((o) => !o)} className="btn btn-primary !py-2 !px-4 text-xs">{open ? "Close Form" : "+ Add Product"}</button>
      </div>

      <div className="bg-white border border-stone/20 p-4 grid sm:grid-cols-4 gap-3 items-end text-xs">
        <div>
          <label className="label">Category</label>
          <select className="field !py-2 !min-h-0 bg-white text-xs" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Fabric Name</label>
          <input placeholder="e.g. Boski, Cotton, Giza…" className="field !py-2 !min-h-0 text-xs" value={fabricName} onChange={(e) => setFabricName(e.target.value)} />
        </div>
        <div>
          <label className="label">Search</label>
          <input placeholder="Search product, SKU, quality…" className="field !py-2 !min-h-0 text-xs" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {(q || categoryFilter || fabricName) && (
            <button type="button" onClick={() => { setQ(""); setCategoryFilter(""); setFabricName(""); }}
              className="btn btn-outline-dark !py-2 !px-4 !min-h-0 text-xs w-full">
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {open && (
        <form onSubmit={submit} className="bg-white border border-bordeaux/40 p-5 space-y-4">
          <h2 className="font-serif text-2xl">New Product</h2>
          {err && <p className="text-xs text-red-700">{err}</p>}
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div><label className="label">Name *</label><input required className="field !py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><label className="label">SKU *</label><input required className="field !py-2" value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} /></div>
            <div><label className="label">Variety</label><input className="field !py-2" value={f.variety} onChange={(e) => setF({ ...f, variety: e.target.value })} /></div>
            <div><label className="label">Collection</label><select className="field !py-2 bg-white" value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value })}><option value="">Select…</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">Fabric Category</label><select className="field !py-2 bg-white" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">Quality</label><input className="field !py-2" value={f.quality} onChange={(e) => setF({ ...f, quality: e.target.value })} /></div>
            <div><label className="label">Purchase Price (PKR)</label><input type="number" className="field !py-2" value={f.purchase_price} onChange={(e) => setF({ ...f, purchase_price: e.target.value })} /></div>
            <div><label className="label">Sale Price (PKR) *</label><input required type="number" className="field !py-2" value={f.sale_price} onChange={(e) => setF({ ...f, sale_price: e.target.value })} /></div>
            <div><label className="label">Discount Price (PKR)</label><input type="number" className="field !py-2" value={f.discount_price} onChange={(e) => setF({ ...f, discount_price: e.target.value })} /></div>
            <div><label className="label">Opening Stock</label><input type="number" className="field !py-2" value={f.stock_qty} onChange={(e) => setF({ ...f, stock_qty: e.target.value })} /></div>
            <div><label className="label">Min Stock Alert</label><input type="number" className="field !py-2" value={f.min_stock_alert} onChange={(e) => setF({ ...f, min_stock_alert: e.target.value })} /></div>
            <div><label className="label">Image Path / URL</label><input className="field !py-2" value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} /></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 text-xs border border-stone/20 px-2 py-1 cursor-pointer">
                <input type="checkbox" checked={f.color_ids.includes(c.id)}
                  onChange={() => setF((s) => ({ ...s, color_ids: s.color_ids.includes(c.id) ? s.color_ids.filter((x) => x !== c.id) : [...s.color_ids, c.id] }))} />
                <span className="w-3 h-3 rounded-full border" style={{ background: c.hex_code }} /> {c.name}
              </label>
            ))}
          </div>
          <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Save Product</button>
        </form>
      )}

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone">
            <tr><th className="p-3">SKU</th><th>Product</th><th>Collection / Type</th><th>Cost</th><th>Sale</th><th>Avail / Stock</th><th className="p-3 text-right">Action</th></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-stone/15 hover:bg-stone/5">
                <td className="p-3 text-stone">{p.sku}</td>
                <td className="font-medium">{p.name}</td>
                <td>{p.collection_name} · {p.category_name}</td>
                <td>{p.purchase_price !== undefined ? formatPKR(p.avg_cost || p.purchase_price) : "Restricted"}</td>
                <td>{formatPKR(p.effective_price)}</td>
                <td><span className={p.available_qty <= p.min_stock_alert ? "text-red-700 font-semibold" : ""}>{p.available_qty} / {p.stock_qty}</span></td>
                <td className="p-3 text-right"><button onClick={async () => { if (await dialog.confirm({ title: `Delete ${p.name}`, message: `Are you sure you want to delete "${p.name}" (${p.sku})?`, confirmLabel: "Delete" })) delProd(p.id); }} className="text-stone hover:text-bordeaux"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function InventoryView() {
  const { data } = useGetInventorySummaryQuery();
  const [adjust, { isLoading }] = useCreateStockAdjustmentMutation();
  const [f, setF] = useState({ product: "", adjustment_type: "increase", quantity: 1, reason: "" });
  const [msg, setMsg] = useState("");
  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Inventory &amp; Stock Valuation</h1>
      {data?.totals && (
        <div className="grid sm:grid-cols-4 gap-4">
          <div className="bg-white border border-stone/20 p-4"><p className="label">Total Units</p><p className="font-serif text-3xl">{data.totals.total_units}</p></div>
          <div className="bg-white border border-stone/20 p-4"><p className="label">Stock Value (WAC)</p><p className="font-serif text-3xl">{formatPKR(data.totals.total_stock_value)}</p></div>
          <div className="bg-white border border-stone/20 p-4"><p className="label">Low Stock</p><p className="font-serif text-3xl text-amber-700">{data.totals.low_stock}</p></div>
          <div className="bg-white border border-stone/20 p-4"><p className="label">Out of Stock</p><p className="font-serif text-3xl text-red-700">{data.totals.out_of_stock}</p></div>
        </div>
      )}

      <form onSubmit={async (e) => { e.preventDefault(); setMsg(""); await adjust({ ...f, product: Number(f.product), quantity: Number(f.quantity) }).unwrap(); setF({ product: "", adjustment_type: "increase", quantity: 1, reason: "" }); setMsg("Stock adjusted & recorded in Stock Ledger."); }}
        className="bg-white border border-stone/20 p-5 grid sm:grid-cols-5 gap-3 items-end text-xs">
        <div className="sm:col-span-2"><label className="label">Product *</label><select required className="field !py-2 bg-white" value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })}><option value="">Select product…</option>{items.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></div>
        <div><label className="label">Type</label><select className="field !py-2 bg-white" value={f.adjustment_type} onChange={(e) => setF({ ...f, adjustment_type: e.target.value })}><option value="increase">Increase (+)</option><option value="decrease">Decrease (-)</option><option value="damaged">Damaged (-)</option></select></div>
        <div><label className="label">Qty *</label><input type="number" min={1} required className="field !py-2" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} /></div>
        <button disabled={isLoading} className="btn btn-primary !py-2.5 text-xs">Post Adjustment</button>
        <div className="sm:col-span-5"><input required placeholder="Adjustment reason (recorded in audit trail)…" className="field !py-2" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
        {msg && <p className="sm:col-span-5 text-green-700">{msg}</p>}
      </form>

      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone">
            <tr><th className="p-3">SKU</th><th>Product</th><th>Collection</th><th>Stock</th><th>Reserved</th><th>Available</th><th>Avg Cost</th><th className="p-3 text-right">Value</th></tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-t border-stone/15">
                <td className="p-3 text-stone">{p.sku}</td><td className="font-medium">{p.name}</td><td>{p.collection}</td>
                <td>{p.stock_qty}</td><td>{p.reserved_qty}</td>
                <td className={p.status === "out_of_stock" ? "text-red-700 font-semibold" : p.status === "low_stock" ? "text-amber-700 font-semibold" : ""}>{p.available_qty}</td>
                <td>{formatPKR(p.avg_cost)}</td><td className="p-3 text-right font-medium">{formatPKR(p.stock_value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StockLedgerView() {
  const [q, setQ] = useState("");
  const { data } = useGetStockLedgerQuery(q);
  const rows = data?.results || [];
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <h1 className="font-serif text-3xl">Permanent Stock Ledger</h1>
        <input placeholder="Filter ref, SKU, product…" className="field !py-2 !min-h-0 text-xs w-64" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="bg-white border border-stone/20 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone/5 text-left uppercase text-stone">
            <tr><th className="p-3">Date</th><th>Product</th><th>Type</th><th>Reference</th><th>In</th><th>Out</th><th>Balance</th><th>Unit Cost</th><th>Notes</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone/15">
                <td className="p-3 text-stone whitespace-nowrap">{new Date(r.transaction_date).toLocaleString()}</td>
                <td className="font-medium">{r.product_name}</td>
                <td className="uppercase">{r.transaction_type}</td>
                <td>{r.reference_no}</td>
                <td className="text-green-700 font-medium">{r.stock_in || "—"}</td>
                <td className="text-red-700 font-medium">{r.stock_out || "—"}</td>
                <td className="font-semibold">{r.balance_after}</td>
                <td>{formatPKR(r.unit_cost)}</td>
                <td className="text-stone max-w-xs truncate">{r.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
