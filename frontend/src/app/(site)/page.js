import Link from "next/link";
import Hero from "@/components/home/Hero";
import { FeaturedCollections, BrandStory, WhyChoose, PromoBanner, Testimonials, SectionHead } from "@/components/home/Sections";
import { FounderHome } from "@/components/home/Founder";
import NewsletterForm from "@/components/home/NewsletterForm";
import ProductGrid from "@/components/shop/ProductGrid";
import { Reveal } from "@/components/animation/Motion";
import { fetchCategories, fetchProducts } from "@/lib/backend-api";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: `${site.name} – Premium Men's Unstitched Fabrics | Boski, Cotton, Khaddar, Wash & Wear` },
  description: site.description,
};

export default async function HomePage() {
  const [allCats, bestRaw] = await Promise.all([
    fetchCategories(),
    fetchProducts({ bestseller: true, limit: 8 }),
  ]);
  const categories = allCats.slice(0, 4);
  const best = bestRaw.length >= 4 ? bestRaw : await fetchProducts({ limit: 8 });

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url,
    logo: `${site.url}/icon.svg`, founder: { "@type": "Person", name: "Fahad Afzal" },
    contactPoint: { "@type": "ContactPoint", telephone: site.whatsapp.international, contactType: "customer service" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />
      <FeaturedCollections categories={categories} />
      <section className="bg-smoke pb-20 lg:pb-32">
        <div className="container-x">
          <SectionHead eyebrow="Bestselling" title="Most Loved Fabrics">Our most sought-after unstitched fabrics, chosen by customers who value distinction.</SectionHead>
          <ProductGrid products={best} />
          <Reveal className="text-center mt-14"><Link href="/shop" className="btn btn-outline-dark">View All Products</Link></Reveal>
        </div>
      </section>
      <BrandStory />
      <WhyChoose />
      <FounderHome />
      <PromoBanner />
      <Testimonials />
      <section className="bg-ink text-smoke py-20 lg:py-28 text-center">
        <div className="container-x">
          <p className="eyebrow mb-4">Newsletter</p>
          <h2 className="h-display text-4xl sm:text-5xl lg:text-6xl">Stay Connected With BinFahad Fabric&apos;s</h2>
          <p className="text-smoke/70 mt-5 mb-10 max-w-lg mx-auto">Be the first to know about new arrivals, exclusive collections and offers.</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
