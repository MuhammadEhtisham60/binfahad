import Catalog from "@/components/shop/Catalog";
import { getCategories } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Shop All Men's Unstitched Fabrics",
  description: "Browse all premium men's unstitched fabrics – Boski, Cotton, Khaddar and Wash & Wear – from FA Fabric's.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }) {
  const sp = await searchParams;
  const q = sp.q;
  return (
    <Catalog searchParams={sp} eyebrow="The Collection" title={q ? `Results for “${q}”` : "Shop All"}
      subtitle="Premium men's unstitched fabrics, curated for the modern gentleman." image="/images/hero.jpg" />
  );
}
