"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload, ArrowLeft } from "lucide-react";
import Link from "next/link";
import Img from "@/components/ui/Img";

export default function ProductForm({ product, categories }) {
  const router = useRouter();
  const isEdit = !!product?.id;

  const [v, setV] = useState({
    name: product?.name || "",
    sku: product?.sku || "",
    category_id: product?.category_id || categories[0]?.id || "",
    quality: product?.quality || "",
    description: product?.description || "",
    composition: product?.composition || "",
    length: product?.length || "4.5 meters (per suit)",
    price: product?.price ?? "",
    compare_price: product?.compare_price || "",
    stock: product?.stock ?? 10,
    featured: !!product?.featured,
    bestseller: !!product?.bestseller,
    images: product?.images?.length ? product.images : [],
    colors: product?.colors?.length ? product.colors : [{ name: "Off White", hex: "#f2f4f3" }],
  });

  const [errors, setErrors] = useState({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k, val) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((s) => ({ ...s, [k]: undefined }));
  };

  async function uploadFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setErr("");
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Upload failed");
      set("images", [...v.images, ...d.urls]);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function addColor() {
    set("colors", [...v.colors, { name: "", hex: "#0a0908" }]);
  }
  function updateColor(idx, patch) {
    set("colors", v.colors.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  }
  function removeColor(idx) {
    set("colors", v.colors.filter((_, i) => i !== idx));
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setErrors({});
    setBusy(true);
    const payload = {
      ...v,
      colors: v.colors.filter((c) => c.name.trim()),
      price: Number(v.price),
      compare_price: Number(v.compare_price) || 0,
      stock: Number(v.stock),
      category_id: Number(v.category_id),
    };
    try {
      const r = await fetch(isEdit ? `/api/admin/products/${product.id}` : "/api/admin/products", {
        method: isEdit ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (d.errors) setErrors(d.errors);
        throw new Error(d.error || "Could not save product");
      }
      router.push("/admin/products");
      router.refresh();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href="/admin/products" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-stone hover:text-bordeaux mb-2">
            <ArrowLeft size={14} /> Back to Products
          </Link>
          <h1 className="font-serif text-4xl">{isEdit ? `Edit: ${product.name}` : "Add New Product"}</h1>
        </div>
        <button type="submit" disabled={busy || uploading} className="btn btn-primary">
          {busy ? "Saving…" : isEdit ? "Save Changes" : "Create Product"}
        </button>
      </div>

      {err && <div role="alert" className="p-4 bg-red-50 border border-red-300 text-red-900 text-sm">{err}</div>}

      <div className="bg-white border border-taupe/40 p-6 space-y-5">
        <h2 className="font-serif text-2xl">Basic Information</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="label" htmlFor="p-name">Product Name *</label>
            <input id="p-name" className={`field ${errors.name ? "field-error" : ""}`} value={v.name} onChange={(e) => set("name", e.target.value)} required />
            {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="p-sku">SKU *</label>
            <input id="p-sku" className={`field ${errors.sku ? "field-error" : ""}`} value={v.sku} onChange={(e) => set("sku", e.target.value)} required />
            {errors.sku && <p className="text-xs text-red-700 mt-1">{errors.sku}</p>}
          </div>
          <div>
            <label className="label" htmlFor="p-cat">Category *</label>
            <select id="p-cat" className={`field bg-white ${errors.category_id ? "field-error" : ""}`} value={v.category_id} onChange={(e) => set("category_id", e.target.value)} required>
              <option value="">Select category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.category_id && <p className="text-xs text-red-700 mt-1">{errors.category_id}</p>}
          </div>
          <div>
            <label className="label" htmlFor="p-qual">Fabric Quality</label>
            <input id="p-qual" placeholder="e.g. Premium Boski" className="field" value={v.quality} onChange={(e) => set("quality", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="p-comp">Fabric Composition</label>
            <input id="p-comp" placeholder="e.g. 100% Cotton" className="field" value={v.composition} onChange={(e) => set("composition", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="p-len">Fabric Length</label>
            <input id="p-len" placeholder="e.g. 4.5 meters (per suit)" className="field" value={v.length} onChange={(e) => set("length", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="p-desc">Description</label>
            <textarea id="p-desc" rows={4} className="field" value={v.description} onChange={(e) => set("description", e.target.value)} />
          </div>
        </div>
      </div>

      <div className="bg-white border border-taupe/40 p-6 space-y-5">
        <h2 className="font-serif text-2xl">Pricing, Stock &amp; Visibility</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <div>
            <label className="label" htmlFor="p-price">Price (PKR) *</label>
            <input id="p-price" type="number" min="1" className={`field ${errors.price ? "field-error" : ""}`} value={v.price} onChange={(e) => set("price", e.target.value)} required />
            {errors.price && <p className="text-xs text-red-700 mt-1">{errors.price}</p>}
          </div>
          <div>
            <label className="label" htmlFor="p-cmp">Compare Price (PKR)</label>
            <input id="p-cmp" type="number" min="0" className="field" value={v.compare_price} onChange={(e) => set("compare_price", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="p-stock">Stock Quantity *</label>
            <input id="p-stock" type="number" min="0" className={`field ${errors.stock ? "field-error" : ""}`} value={v.stock} onChange={(e) => set("stock", e.target.value)} required />
            {errors.stock && <p className="text-xs text-red-700 mt-1">{errors.stock}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[#49111c]" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} />
            Featured Product
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[#49111c]" checked={v.bestseller} onChange={(e) => set("bestseller", e.target.checked)} />
            Bestselling Product
          </label>
        </div>
      </div>

      <div className="bg-white border border-taupe/40 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Product Images</h2>
          <label className="btn btn-outline-dark !py-2 !px-4 cursor-pointer">
            <Upload size={15} /> {uploading ? "Uploading…" : "Upload Images"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={uploadFiles} className="sr-only" disabled={uploading} />
          </label>
        </div>
        {v.images.length === 0 ? (
          <p className="text-sm text-stone">No images uploaded yet. Upload JPG, PNG, or WebP files (max 6MB each).</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {v.images.map((src, i) => (
              <div key={i} className="relative aspect-[4/5] border border-taupe/40 bg-stone/10 group">
                <Img src={src} alt="" sizes="200px" />
                <button type="button" onClick={() => set("images", v.images.filter((_, idx) => idx !== i))}
                  aria-label="Remove image" className="absolute top-2 right-2 bg-ink/80 text-smoke p-1.5 hover:bg-red-700">
                  <Trash2 size={14} />
                </button>
                {i === 0 && <span className="absolute bottom-2 left-2 bg-ink/80 text-smoke text-[0.6rem] uppercase tracking-widest px-2 py-0.5">Main</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-taupe/40 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Available Colors</h2>
          <button type="button" onClick={addColor} className="btn btn-outline-dark !py-2 !px-4"><Plus size={15} /> Add Color</button>
        </div>
        <div className="space-y-3">
          {v.colors.map((c, i) => (
            <div key={i} className="flex items-center gap-3">
              <input type="color" value={c.hex} onChange={(e) => updateColor(i, { hex: e.target.value })} aria-label="Color swatch" className="w-12 h-12 border border-taupe/50 p-1 cursor-pointer bg-white" />
              <input placeholder="Color name (e.g. Charcoal)" className="field flex-1" value={c.name} onChange={(e) => updateColor(i, { name: e.target.value })} />
              <button type="button" onClick={() => removeColor(i)} aria-label="Remove color" className="p-3 text-stone hover:text-red-700"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={busy || uploading} className="btn btn-primary">
          {busy ? "Saving…" : isEdit ? "Save Changes" : "Create Product"}
        </button>
      </div>
    </form>
  );
}
