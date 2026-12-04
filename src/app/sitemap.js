import { getProducts, getCategories } from "@/lib/repo";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export default function sitemap() {
  const now = new Date();
  const statics = ["", "/shop", "/about", "/contact", "/privacy-policy", "/terms-and-conditions", "/return-exchange-policy"].map((p) => ({ url: site.url + p, lastModified: now, priority: p === "" ? 1 : 0.7 }));
  const cats = getCategories().map((c) => ({ url: `${site.url}/collections/${c.slug}`, lastModified: now, priority: 0.8 }));
  const prods = getProducts().map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: now, priority: 0.6 }));
  return [...statics, ...cats, ...prods];
}
