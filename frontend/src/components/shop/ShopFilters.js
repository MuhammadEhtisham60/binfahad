"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

const SORTS = [["newest", "Newest"], ["price-asc", "Price: Low to High"], ["price-desc", "Price: High to Low"], ["name-asc", "Name: A–Z"]];
const PRICES = [["", "Any price"], ["0-4000", "Under PKR 4,000"], ["4000-6000", "PKR 4,000 – 6,000"], ["6000-100000", "Above PKR 6,000"]];

export default function ShopFilters({ categories, showCategory, total }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);

  const set = (patch) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    router.push(`${path}?${p.toString()}`, { scroll: false });
  };
  const price = sp.get("min") || sp.get("max") ? `${sp.get("min") || 0}-${sp.get("max") || 100000}` : "";
  const hasFilters = ["q", "category", "min", "max", "stock"].some((k) => sp.get(k));

  const selectCls = "field !py-2.5 bg-smoke";
  const panel = (
    <div className="grid sm:grid-cols-2 lg:flex lg:items-end gap-4 lg:gap-6">
      {showCategory && (
        <div className="lg:w-48"><label className="label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className={selectCls} value={sp.get("category") || ""} onChange={(e) => set({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select></div>
      )}
      <div className="lg:w-52"><label className="label" htmlFor="f-price">Price</label>
        <select id="f-price" className={selectCls} value={price} onChange={(e) => { const [min, max] = e.target.value.split("-"); set({ min: min === undefined || e.target.value === "" ? "" : min, max: max || "" }); }}>
          {PRICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></div>
      <label className="flex items-center gap-2 text-sm lg:pb-3 cursor-pointer">
        <input type="checkbox" className="w-4 h-4 accent-[#49111c]" checked={sp.get("stock") === "1"} onChange={(e) => set({ stock: e.target.checked ? "1" : "" })} /> In stock only
      </label>
      {hasFilters && <button onClick={() => router.push(path)} className="text-sm underline text-bordeaux lg:pb-3 text-left">Clear filters</button>}
    </div>
  );

  return (
    <div className="border-y border-taupe/40 py-5 mb-10">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <p className="text-sm text-stone" aria-live="polite">{total} {total === 1 ? "product" : "products"}</p>
        <div className="hidden lg:block flex-1 px-8">{panel}</div>
        <div className="flex items-end gap-3">
          <button className="lg:hidden btn btn-outline-dark !py-2.5 !px-4" onClick={() => setOpen(true)}><SlidersHorizontal size={14} /> Filters</button>
          <div><label className="label sr-only" htmlFor="f-sort">Sort</label>
            <select id="f-sort" className={selectCls} value={sp.get("sort") || "newest"} onChange={(e) => set({ sort: e.target.value })}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-[60] bg-ink/70 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute bottom-0 inset-x-0 bg-smoke p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Filters">
            <div className="flex justify-between mb-5"><h2 className="font-serif text-2xl">Filters</h2><button onClick={() => setOpen(false)} aria-label="Close filters"><X /></button></div>
            {panel}
            <button className="btn btn-primary w-full mt-6" onClick={() => setOpen(false)}>Show {total} results</button>
          </div>
        </div>
      )}
    </div>
  );
}
