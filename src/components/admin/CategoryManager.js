"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Upload, X } from "lucide-react";
import Img from "@/components/ui/Img";
import DeleteButton from "./DeleteButton";

const empty = { id: null, name: "", slug: "", description: "", image: "", sort_order: 0 };

export default function CategoryManager({ categories }) {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  function startNew() {
    setForm(empty);
    setErr("");
    setOpen(true);
  }
  function startEdit(c) {
    setForm({ id: c.id, name: c.name, slug: c.slug, description: c.description || "", image: c.image || "", sort_order: c.sort_order || 0 });
    setErr("");
    setOpen(true);
  }

  async function uploadImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      const fd = new FormData();
      fd.append("files", file);
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Upload failed");
      setForm((s) => ({ ...s, image: d.urls[0] }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const url = form.id ? `/api/admin/categories/${form.id}` : "/api/admin/categories";
      const r = await fetch(url, {
        method: form.id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not save category");
      setOpen(false);
      setForm(empty);
      router.refresh();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-4xl">Categories</h1>
          <p className="text-sm text-stone mt-1">{categories.length} fabric collections</p>
        </div>
        <button type="button" onClick={startNew} className="btn btn-primary"><Plus size={16} /> Add Category</button>
      </div>

      {open && (
        <form onSubmit={submit} className="bg-white border border-bordeaux/40 p-6 mb-8 space-y-5 max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl">{form.id ? `Edit ${form.name}` : "New Category"}</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button>
          </div>
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="c-name">Category Name *</label>
              <input id="c-name" required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="c-slug">URL Slug (optional)</label>
              <input id="c-slug" placeholder="auto-generated" className="field" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="c-desc">Description</label>
              <textarea id="c-desc" rows={3} className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <span className="label">Category Banner Image</span>
              <div className="flex items-center gap-4">
                {form.image && <div className="relative w-20 aspect-[4/5] border border-taupe/40 shrink-0"><Img src={form.image} alt="" sizes="80px" /></div>}
                <label className="btn btn-outline-dark !py-2 !px-4 cursor-pointer">
                  <Upload size={15} /> {uploading ? "Uploading…" : "Upload Image"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} className="sr-only" disabled={uploading} />
                </label>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={busy || uploading} className="btn btn-primary">{busy ? "Saving…" : "Save Category"}</button>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-outline-dark">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((c) => (
          <div key={c.id} className="bg-white border border-taupe/40 flex flex-col">
            <div className="relative aspect-[16/10] bg-stone/10"><Img src={c.image} alt={c.name} sizes="400px" /></div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl">{c.name}</h2>
                  <p className="text-xs text-stone">/{c.slug} · {c.product_count} products</p>
                </div>
                <div className="flex items-center">
                  <button type="button" onClick={() => startEdit(c)} aria-label={`Edit ${c.name}`} className="p-2 text-stone hover:text-bordeaux"><Pencil size={16} /></button>
                  <DeleteButton url={`/api/admin/categories/${c.id}`} label={c.name} />
                </div>
              </div>
              <p className="text-sm text-stone mt-3 line-clamp-3">{c.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
