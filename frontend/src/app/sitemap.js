import { fetchProducts, fetchCategories } from "@/lib/backend-api";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const now = new Date();
  const [catsData, prodsData] = await Promise.all([fetchCategories(), fetchProducts()]);
  const statics = ["", "/shop", "/about", "/contact", "/privacy-policy", "/terms-and-conditions", "/return-exchange-policy"].map((p) => ({ url: site.url + p, lastModified: now, priority: p === "" ? 1 : 0.7 }));
  const cats = catsData.map((c) => ({ url: `${site.url}/collections/${c.slug}`, lastModified: now, priority: 0.8 }));
  const prods = prodsData.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: now, priority: 0.6 }));
  return [...statics, ...cats, ...prods];
}
