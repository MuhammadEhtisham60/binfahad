"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Eye, Heart, Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { useSelector } from "react-redux";
import Img from "@/components/ui/Img";
import QuickView from "./QuickView";
import { ColorDots, StockBadge } from "./ProductCard";
import { useCart } from "@/context/CartContext";
import { formatPKR } from "@/lib/format";
import {
  useAddWishlistMutation, useGetFacetsQuery, useGetProductsQuery,
  useGetWishlistQuery, useRemoveWishlistMutation,
} from "@/store/api";

function Accordion({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-taupe/35 py-4">
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-left text-xs uppercase tracking-[0.22em] font-medium text-ink">
        <span>{title}</span>
        <ChevronDown size={15} className={`transition-transform duration-300 text-stone ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="mt-4 space-y-2.5">{children}</div>}
    </div>
  );
}

// Normalize Django API product into the exact card shape used by QuickView & Cart
function mapApiProduct(p) {
  const imgs = (p.images || []).map((i) => i.url || i.image_url).filter(Boolean);
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category_name: p.category_name || p.variety || "",
    collection_name: p.collection_name || "",
    quality: p.quality || p.variety || "",
    description: p.description || "",
    composition: p.composition || "",
    length: p.length || "",
    price: Number(p.effective_price ?? p.sale_price ?? 0),
    compare_price: p.discount_price && Number(p.discount_price) < Number(p.sale_price) ? Number(p.sale_price) : 0,
    stock: Number(p.available_qty ?? p.stock_qty ?? 0),
    images: imgs.length ? imgs : ["/images/hero/signature-packaging.jpg"],
    colors: (p.colors || []).map((c) => ({ name: c.name, hex: c.hex_code || c.hex || "#0a0908" })),
  };
}

export default function AllCollectionsCatalog({ initialQ = "", fallbackProducts = [], fallbackCategories = [] }) {
  const { add } = useCart();
  const { access } = useSelector((s) => s.auth);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [qv, setQv] = useState(null);

  const [filters, setFilters] = useState({
    search: initialQ,
    collection: [],
    category: [],
    availability: "",
    min_price: "",
    max_price: "",
    color: [],
    quality: [],
    length: [],
    discounted: false,
    sort: "newest",
    page: 1,
  });

  const queryParams = useMemo(() => ({
    search: filters.search,
    collection: filters.collection.join(","),
    category: filters.category.join(","),
    availability: filters.availability,
    min_price: filters.min_price,
    max_price: filters.max_price,
    color: filters.color.join(","),
    quality: filters.quality.join(","),
    length: filters.length.join(","),
    discounted: filters.discounted ? "1" : "",
    sort: filters.sort,
    page: filters.page,
  }), [filters]);

  const { data: facets } = useGetFacetsQuery();
  const { data: apiData, isFetching, isError } = useGetProductsQuery(queryParams);
  const { data: wishlist = [] } = useGetWishlistQuery(undefined, { skip: !access });
  const [addWish] = useAddWishlistMutation();
  const [remWish] = useRemoveWishlistMutation();

  const wishIds = useMemo(() => new Set(wishlist.map((w) => w.id)), [wishlist]);

  const toggleArr = (key, val) =>
    setFilters((f) => ({
      ...f,
      page: 1,
      [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val],
    }));

  const clearAll = () =>
    setFilters({
      search: "", collection: [], category: [], availability: "", min_price: "", max_price: "",
      color: [], quality: [], length: [], discounted: false, sort: "newest", page: 1,
    });

  // Use live Django database results; gracefully fall back to local catalog if Django server is offline
  const products = useMemo(() => {
    if (apiData?.results) return apiData.results.map(mapApiProduct);
    if (!isError) return [];
    let list = [...fallbackProducts];
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || (p.quality || "").toLowerCase().includes(q));
    }
    if (filters.category.length) list = list.filter((p) => filters.category.includes(p.category_slug));
    if (filters.availability === "in_stock") list = list.filter((p) => p.stock > 0);
    if (filters.availability === "out_of_stock") list = list.filter((p) => p.stock <= 0);
    if (filters.min_price) list = list.filter((p) => p.price >= Number(filters.min_price));
    if (filters.max_price) list = list.filter((p) => p.price <= Number(filters.max_price));
    if (filters.discounted) list = list.filter((p) => p.compare_price > p.price);
    if (filters.sort === "price_asc") list.sort((a, b) => a.price - b.price);
    if (filters.sort === "price_desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [apiData, isError, fallbackProducts, filters]);

  const totalCount = apiData?.count ?? products.length;
  const maxSlider = facets?.max_price || 15000;

  const sidebarContent = (
    <div className="text-sm">
      <div className="flex items-center justify-between pb-3 border-b border-taupe/50">
        <span className="font-serif text-2xl">Filters</span>
        <button type="button" onClick={clearAll} className="text-xs uppercase tracking-widest text-bordeaux underline">Reset</button>
      </div>

      <Accordion title="All Collections">
        {(facets?.collections || fallbackCategories).map((c) => (
          <label key={c.slug} className="flex items-center justify-between gap-2 cursor-pointer text-stone hover:text-ink">
            <span className="flex items-center gap-2.5">
              <input type="checkbox" className="w-4 h-4 accent-[#49111c]"
                checked={filters.collection.includes(c.slug)} onChange={() => toggleArr("collection", c.slug)} />
              <span>{c.name}</span>
            </span>
            {c.product_count !== undefined && <span className="text-xs text-stone/60">({c.product_count})</span>}
          </label>
        ))}
      </Accordion>

      <Accordion title="Availability">
        {[["", "All Items"], ["in_stock", `In Stock ${facets ? `(${facets.in_stock_count})` : ""}`], ["out_of_stock", `Out of Stock ${facets ? `(${facets.out_of_stock_count})` : ""}`]].map(([val, lbl]) => (
          <label key={val || "all"} className="flex items-center gap-2.5 cursor-pointer text-stone hover:text-ink">
            <input type="radio" name="avail" className="w-4 h-4 accent-[#49111c]"
              checked={filters.availability === val} onChange={() => setFilters((f) => ({ ...f, availability: val, page: 1 }))} />
            <span>{lbl}</span>
          </label>
        ))}
      </Accordion>

      <Accordion title="Price (PKR)">
        <div className="grid grid-cols-2 gap-2">
          <input type="number" placeholder="Min" className="field !py-2 !min-h-0 text-xs"
            value={filters.min_price} onChange={(e) => setFilters((f) => ({ ...f, min_price: e.target.value, page: 1 }))} />
          <input type="number" placeholder="Max" className="field !py-2 !min-h-0 text-xs"
            value={filters.max_price} onChange={(e) => setFilters((f) => ({ ...f, max_price: e.target.value, page: 1 }))} />
        </div>
        <input type="range" min={0} max={maxSlider} step={250}
          value={Number(filters.max_price || maxSlider)}
          onChange={(e) => setFilters((f) => ({ ...f, max_price: e.target.value, page: 1 }))}
          className="w-full accent-[#49111c] mt-2" />
        <p className="text-xs text-stone">Up to {formatPKR(filters.max_price || maxSlider)}</p>
      </Accordion>

      <Accordion title="Color">
        <div className="flex flex-wrap gap-2">
          {(facets?.colors || []).map((c) => {
            const active = filters.color.includes(c.name);
            return (
              <button key={c.name} type="button" title={c.name} onClick={() => toggleArr("color", c.name)}
                className={`flex items-center gap-1.5 px-2.5 py-1 border text-xs transition ${active ? "border-bordeaux bg-bordeaux text-smoke" : "border-taupe/40 text-stone hover:border-ink"}`}>
                <span className="w-3 h-3 rounded-full border border-stone/30 shrink-0" style={{ background: c.hex_code }} />
                {c.name}
              </button>
            );
          })}
        </div>
      </Accordion>

      <Accordion title="Fabric Type">
        {(facets?.categories || fallbackCategories).map((c) => (
          <label key={c.slug} className="flex items-center gap-2.5 cursor-pointer text-stone hover:text-ink">
            <input type="checkbox" className="w-4 h-4 accent-[#49111c]"
              checked={filters.category.includes(c.slug)} onChange={() => toggleArr("category", c.slug)} />
            <span>{c.name}</span>
          </label>
        ))}
      </Accordion>

      <Accordion title="Fabric Quality" defaultOpen={false}>
        {(facets?.qualities || []).map((q) => (
          <label key={q} className="flex items-center gap-2.5 cursor-pointer text-stone hover:text-ink">
            <input type="checkbox" className="w-4 h-4 accent-[#49111c]"
              checked={filters.quality.includes(q)} onChange={() => toggleArr("quality", q)} />
            <span>{q}</span>
          </label>
        ))}
      </Accordion>

      <Accordion title="Length" defaultOpen={false}>
        {(facets?.lengths || ["4.5 meters"]).map((l) => (
          <label key={l} className="flex items-center gap-2.5 cursor-pointer text-stone hover:text-ink">
            <input type="checkbox" className="w-4 h-4 accent-[#49111c]"
              checked={filters.length.includes(l)} onChange={() => toggleArr("length", l)} />
            <span>{l}</span>
          </label>
        ))}
      </Accordion>

      <Accordion title="Discounts / Offers" defaultOpen={false}>
        <label className="flex items-center gap-2.5 cursor-pointer text-stone hover:text-ink">
          <input type="checkbox" className="w-4 h-4 accent-[#49111c]"
            checked={filters.discounted} onChange={(e) => setFilters((f) => ({ ...f, discounted: e.target.checked, page: 1 }))} />
          <span>On Sale / Discounted Only</span>
        </label>
      </Accordion>
    </div>
  );

  return (
    <div className="grid lg:grid-cols-[270px_1fr] gap-10 lg:gap-12 items-start">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block sticky top-28">{sidebarContent}</aside>

      {/* Mobile Filter Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60] bg-ink/75 lg:hidden" onClick={() => setDrawerOpen(false)}>
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm bg-smoke p-6 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters" className="p-2"><X size={20} /></button>
            </div>
            {sidebarContent}
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn btn-primary w-full mt-6">Show {totalCount} Products</button>
          </div>
        </div>
      )}

      {/* Right Product Grid Area */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-taupe/40">
          <div className="flex items-center gap-3 flex-1 min-w-[220px]">
            <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden btn btn-outline-dark !py-2.5 !px-4">
              <SlidersHorizontal size={14} /> Filters
            </button>
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone" />
              <input value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
                placeholder="Search fabrics, SKU, variety…" className="field !pl-10 !py-2.5 !min-h-[44px] text-sm" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs uppercase tracking-widest text-stone">{totalCount} items</span>
            <select value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
              className="field !py-2.5 !min-h-[44px] !w-auto bg-smoke text-sm">
              <option value="newest">Newest Arrivals</option>
              <option value="bestselling">Bestselling</option>
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {isFetching && !products.length ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}
          </div>
        ) : !products.length ? (
          <div className="text-center py-20 border border-dashed border-taupe/50">
            <p className="font-serif text-3xl">No matching fabrics found</p>
            <p className="text-stone mt-2">Try clearing or adjusting your active filters.</p>
            <button type="button" onClick={clearAll} className="btn btn-outline-dark mt-6">Clear All Filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10">
            {products.map((p) => {
              const out = p.stock < 1;
              const wished = wishIds.has(p.id);
              return (
                <article key={p.id} className="group">
                  <div className="relative aspect-[4/5] bg-stone/10 img-zoom">
                    <Link href={`/product/${p.slug}`} className="absolute inset-0">
                      <Img src={p.images[0]} alt={p.name} sizes="(max-width:640px) 50vw, 33vw" />
                    </Link>
                    {p.compare_price > p.price && (
                      <span className="absolute top-3 left-3 bg-bordeaux text-smoke text-[0.62rem] tracking-widest uppercase px-2.5 py-1">Offer</span>
                    )}
                    <button type="button" aria-label="Toggle wishlist"
                      onClick={() => {
                        if (!access) { window.location.href = "/account/login"; return; }
                        wished ? remWish(p.id) : addWish(p.id);
                      }}
                      className={`absolute top-3 right-3 w-9 h-9 grid place-items-center bg-smoke/90 transition ${wished ? "text-bordeaux" : "text-ink/70 hover:text-bordeaux"}`}>
                      <Heart size={16} fill={wished ? "currentColor" : "none"} />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 flex translate-y-0 lg:translate-y-full lg:group-hover:translate-y-0 transition-transform duration-500">
                      <button type="button" onClick={() => setQv(p)} className="flex-1 bg-ink/90 text-smoke text-[0.68rem] tracking-[0.18em] uppercase py-3 flex items-center justify-center gap-1.5 min-h-[44px]">
                        <Eye size={14} /> Quick View
                      </button>
                      <button type="button" disabled={out} onClick={() => add(p, p.colors[0]?.name)}
                        className="flex-1 bg-bordeaux text-smoke text-[0.68rem] tracking-[0.18em] uppercase py-3 flex items-center justify-center gap-1.5 hover:bg-bordeaux-light disabled:opacity-60 min-h-[44px]">
                        <ShoppingBag size={14} /> {out ? "Sold Out" : "Add"}
                      </button>
                    </div>
                  </div>
                  <div className="pt-4 space-y-1">
                    <p className="text-[0.65rem] tracking-[0.22em] uppercase text-taupe">{p.collection_name || p.category_name} · {p.quality}</p>
                    <h3 className="font-serif text-xl leading-tight"><Link href={`/product/${p.slug}`} className="hover:text-bordeaux">{p.name}</Link></h3>
                    <div className="flex items-baseline gap-3">
                      <span className="text-sm font-medium">{formatPKR(p.price)}</span>
                      {p.compare_price > p.price && <span className="text-xs line-through text-stone/60">{formatPKR(p.compare_price)}</span>}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <ColorDots colors={p.colors} />
                      <StockBadge stock={p.stock} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {(apiData?.next || apiData?.previous) && (
          <div className="flex items-center justify-center gap-4 mt-14">
            <button type="button" disabled={!apiData?.previous} onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
              className="btn btn-outline-dark !py-2.5">Previous</button>
            <span className="text-xs uppercase tracking-widest text-stone">Page {filters.page}</span>
            <button type="button" disabled={!apiData?.next} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              className="btn btn-outline-dark !py-2.5">Next</button>
          </div>
        )}
      </div>

      {qv && <QuickView product={qv} onClose={() => setQv(null)} />}
    </div>
  );
}
