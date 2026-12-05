import { Suspense } from "react";
import PageBanner from "@/components/layout/PageBanner";
import ShopFilters from "./ShopFilters";
import ProductGrid from "./ProductGrid";
import { fetchCategories, fetchProducts } from "@/lib/backend-api";

export default async function Catalog({ category, searchParams = {}, title, subtitle, image, eyebrow, count }) {
  const sp = searchParams;
  const [products, categories] = await Promise.all([
    fetchProducts({
      category: category?.slug || sp.category, q: sp.q, sort: sp.sort, minPrice: sp.min, maxPrice: sp.max, inStock: sp.stock === "1",
    }),
    fetchCategories(),
  ]);
  return (
    <>
      <PageBanner eyebrow={eyebrow} title={title} subtitle={subtitle} image={image} />
      <section className="bg-smoke py-14 lg:py-20">
        <div className="container-x">
          {category && count !== undefined && <p className="text-center text-stone mb-10 text-sm tracking-widest uppercase">{count} {count === 1 ? "product" : "products"} in this collection</p>}
          <Suspense fallback={<div className="skeleton h-16 mb-10" />}>
            <ShopFilters categories={categories} showCategory={!category} total={products.length} />
          </Suspense>
          <ProductGrid key={JSON.stringify(sp)} products={products} />
        </div>
      </section>
    </>
  );
}
