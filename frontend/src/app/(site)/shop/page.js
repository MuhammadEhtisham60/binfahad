import PageBanner from "@/components/layout/PageBanner";
import AllCollectionsCatalog from "@/components/shop/AllCollectionsCatalog";
import { getCategories, getProducts } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "All Collections – Men's Unstitched Fabrics",
  description: "Explore all BinFahad Fabric's collections with dynamic filters for collection, fabric type, color, quality, length, price, and offers.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }) {
  const sp = await searchParams;
  const fallbackProducts = getProducts();
  const fallbackCategories = getCategories();
  return (
    <>
      <PageBanner
        eyebrow="All Collections"
        title={sp.q ? `Results for “${sp.q}”` : "All Collections"}
        subtitle="Explore our complete range of premium men's unstitched fabrics — filter by collection, fabric type, color, quality, and price."
        image="/images/hero.jpg"
      />
      <section className="bg-smoke py-14 lg:py-20">
        <div className="container-x">
          <AllCollectionsCatalog
            initialQ={sp.q || ""}
            fallbackProducts={fallbackProducts}
            fallbackCategories={fallbackCategories}
          />
        </div>
      </section>
    </>
  );
}
