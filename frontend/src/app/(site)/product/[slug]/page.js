import { notFound } from "next/navigation";
import Link from "next/link";
import ProductDetail from "@/components/shop/ProductDetail";
import ProductGrid from "@/components/shop/ProductGrid";
import { fetchProductBySlug, fetchRelatedProducts } from "@/lib/backend-api";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await fetchProductBySlug(slug);
  if (!p) return {};
  const desc = p.description.slice(0, 155);
  return {
    title: `${p.name} – ${p.quality}`,
    description: desc,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: `${p.name} | ${site.name}`, description: desc, type: "website", images: p.images[0] ? [p.images[0]] : undefined },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const p = await fetchProductBySlug(slug);
  if (!p) notFound();
  const related = await fetchRelatedProducts(p);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.description,
    image: p.images.map((i) => (i.startsWith("http") ? i : site.url + i)), category: p.category_name, brand: { "@type": "Brand", name: site.name },
    offers: { "@type": "Offer", priceCurrency: "PKR", price: p.price, url: `${site.url}/product/${p.slug}`,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="bg-smoke pt-32 lg:pt-40 pb-20">
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="text-xs tracking-widest uppercase text-stone mb-8">
            <Link href="/" className="hover:text-bordeaux">Home</Link> / <Link href="/shop" className="hover:text-bordeaux">Shop</Link>
            {p.category_slug && <> / <Link href={`/collections/${p.category_slug}`} className="hover:text-bordeaux">{p.category_name}</Link></>}
          </nav>
          <ProductDetail product={p} />
        </div>
      </section>
      {related.length > 0 && (
        <section className="bg-smoke pb-24">
          <div className="container-x border-t border-taupe/40 pt-16">
            <h2 className="font-serif text-4xl sm:text-5xl text-center mb-12">You May Also Like</h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}
