import { site } from "@/config/site";
import * as fallbackRepo from "./repo";

const BASE = (process.env.NEXT_PUBLIC_API_URL || site.apiUrl || "https://binfahad-backend.vercel.app/api/v1").replace(/\/$/, "");

async function apiGet(path) {
  const res = await fetch(`${BASE}${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`API ${path} -> ${res.status}`);
  return res.json();
}

function mapCategory(c) {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description || "",
    image: c.resolved_image || c.image_url || "/images/hero/signature-packaging.jpg",
    product_count: Number(c.product_count ?? 0),
  };
}

function mapProduct(p) {
  const imgs = (p.images || []).map((i) => i.url || i.image_url).filter(Boolean);
  const effective = Number(p.effective_price ?? p.sale_price ?? 0);
  const sale = Number(p.sale_price ?? 0);
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category_id: p.category,
    category_name: p.category_name || p.collection_name || p.variety || "",
    category_slug: p.category_slug || p.collection_slug || "",
    collection_name: p.collection_name || "",
    collection_slug: p.collection_slug || "",
    quality: p.quality || p.variety || "",
    description: p.description || "",
    composition: p.composition || "",
    length: p.length || "4.5 meters",
    price: effective,
    compare_price: p.discount_price && Number(p.discount_price) < sale ? sale : 0,
    stock: Number(p.available_qty ?? p.stock_qty ?? 0),
    featured: !!p.is_featured,
    bestseller: !!p.is_bestseller,
    demo: false,
    images: imgs.length ? imgs : ["/images/hero/signature-packaging.jpg"],
    colors: (p.colors || []).map((c) => ({ name: c.name, hex: c.hex_code || c.hex || "#0a0908" })),
  };
}

export async function fetchCategories() {
  try {
    const data = await apiGet("/categories/");
    const list = Array.isArray(data) ? data : data.results || [];
    if (list.length) return list.map(mapCategory);
  } catch {}
  return fallbackRepo.getCategories();
}

export async function fetchCollections() {
  try {
    const data = await apiGet("/collections/");
    const list = Array.isArray(data) ? data : data.results || [];
    if (list.length) return list.map(mapCategory);
  } catch {}
  return fallbackRepo.getCategories();
}

export async function fetchCategoryOrCollection(slug) {
  try {
    const [cats, cols] = await Promise.all([fetchCategories(), fetchCollections()]);
    return cats.find((c) => c.slug === slug) || cols.find((c) => c.slug === slug) || null;
  } catch {}
  return fallbackRepo.getCategory(slug);
}

export async function fetchProducts({ category, collection, q, sort, featured, bestseller, limit, minPrice, maxPrice, inStock } = {}) {
  try {
    const sp = new URLSearchParams();
    if (category) sp.set("category", category);
    if (collection) sp.set("collection", collection);
    if (q) sp.set("search", q);
    if (featured) sp.set("featured", "1");
    if (bestseller) sp.set("bestseller", "1");
    if (inStock) sp.set("availability", "in_stock");
    if (minPrice) sp.set("min_price", String(minPrice));
    if (maxPrice) sp.set("max_price", String(maxPrice));
    const sortMap = { "price-asc": "price_asc", "price-desc": "price_desc", "name-asc": "name_asc", newest: "newest" };
    if (sort && sortMap[sort]) sp.set("sort", sortMap[sort]);
    const data = await apiGet(`/products/?${sp.toString()}`);
    const list = (Array.isArray(data) ? data : data.results || []).map(mapProduct);
    return limit ? list.slice(0, limit) : list;
  } catch {}
  return fallbackRepo.getProducts({ category: category || collection, q, sort, featured, bestseller, limit, minPrice, maxPrice, inStock });
}

export async function fetchProductBySlug(slug) {
  try {
    const data = await apiGet(`/products/by-slug/${encodeURIComponent(slug)}/`);
    if (data?.id) return mapProduct(data);
  } catch {}
  return fallbackRepo.getProduct(slug);
}

export async function fetchRelatedProducts(product, limit = 4) {
  try {
    const list = await fetchProducts({ category: product.category_slug || undefined, limit: limit + 2 });
    return list.filter((p) => p.id !== product.id).slice(0, limit);
  } catch {}
  return fallbackRepo.getRelated(product, limit);
}
