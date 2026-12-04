import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Img from "@/components/ui/Img";
import { Reveal, ImageReveal, SplitHeading } from "@/components/animation/Motion";

export function SectionHead({ eyebrow, title, center = true, light = false, children }) {
  return (
    <div className={`mb-12 lg:mb-16 ${center ? "text-center" : ""}`}>
      <p className="eyebrow mb-4">{eyebrow}</p>
      <SplitHeading text={title} className={`h-display text-4xl sm:text-5xl lg:text-6xl ${light ? "text-smoke" : "text-ink"}`} />
      {children && <p className={`mt-5 max-w-2xl ${center ? "mx-auto" : ""} ${light ? "text-smoke/70" : "text-stone"} leading-relaxed`}>{children}</p>}
    </div>
  );
}

export function FeaturedCollections({ categories }) {
  return (
    <section className="bg-smoke py-20 lg:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Featured Collections" title="Fabrics of Distinction">Four signature collections, each curated for texture, drape and lasting quality.</SectionHead>
        <Reveal stagger={0.12} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative block aspect-[3/4] bg-ink overflow-hidden">
              <div className="absolute inset-0 img-zoom"><Img src={c.image} alt={`${c.name} fabric collection`} sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 25vw" /></div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent transition-opacity duration-500 group-hover:from-bordeaux/90" />
              <div className="absolute inset-0 border border-taupe/0 group-hover:border-taupe/60 m-3 transition-colors duration-500" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-smoke">
                <h3 className="font-serif text-3xl">{c.name} <span className="text-taupe">Collection</span></h3>
                <p className="text-sm text-smoke/70 mt-2 line-clamp-2">{c.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-[0.7rem] tracking-[0.22em] uppercase text-taupe link-underline">Explore Collection <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" /></span>
              </div>
            </Link>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export function BrandStory() {
  return (
    <section className="bg-ink text-smoke py-20 lg:py-32 overflow-hidden">
      <div className="container-x grid lg:grid-cols-2 gap-12 lg:gap-24 items-center">
        <ImageReveal className="relative aspect-[4/5] order-2 lg:order-1" parallax={8}>
          <div data-parallax className="absolute inset-0 -top-[8%] -bottom-[8%]"><Img src="/images/story.jpg" alt="Craftsmanship in fine fabric selection" /></div>
          <div className="absolute inset-4 border border-taupe/40 pointer-events-none" />
        </ImageReveal>
        <div className="order-1 lg:order-2">
          <p className="eyebrow mb-5">Our Philosophy</p>
          <SplitHeading text="BEYOND FABRIC. A STATEMENT OF ELEGANCE." as="h2" className="h-display text-4xl sm:text-5xl lg:text-6xl" />
          <Reveal delay={0.2}>
            <p className="mt-8 text-smoke/70 leading-relaxed text-lg max-w-lg">
              At BinFahad Fabric&apos;s, we believe that exceptional fabric is the foundation of timeless style. Our collections bring together refined textures, quality materials, and sophisticated choices for the modern gentleman.
            </p>
            <Link href="/about" className="btn btn-outline mt-10">Our Story</Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const WHY = [
  ["01", "Premium Fabric Quality", "Every fabric is chosen for its hand-feel, finish and durability."],
  ["02", "Carefully Selected Collections", "A considered range across Boski, Cotton, Khaddar and Wash & Wear."],
  ["03", "Quality You Can Feel", "Refined textures that speak for themselves the moment you touch them."],
  ["04", "Customer-Focused Service", "Friendly, personal support – including direct ordering on WhatsApp."],
];
export function WhyChoose() {
  return (
    <section className="bg-smoke py-20 lg:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Why Choose Us" title="The BinFahad Fabric's Standard" />
        <Reveal stagger={0.1} className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-taupe/40">
          {WHY.map(([n, t, d]) => (
            <div key={n} className="border-r border-b border-taupe/40 p-8 lg:p-10 hover:bg-bordeaux hover:text-smoke group transition-colors duration-500">
              <span className="font-serif text-5xl text-taupe">{n}</span>
              <h3 className="font-serif text-2xl mt-6 mb-3">{t}</h3>
              <p className="text-sm text-stone group-hover:text-smoke/80 leading-relaxed">{d}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export function PromoBanner() {
  return (
    <section className="relative bg-bordeaux text-smoke overflow-hidden py-28 lg:py-44 text-center">
      <div className="absolute inset-0"><Img src="/images/promo.jpg" alt="" sizes="100vw" className="opacity-40 mix-blend-luminosity" /></div>
      <div className="absolute inset-0 bg-gradient-to-b from-bordeaux/70 via-bordeaux/40 to-ink/80" />
      <div className="container-x relative">
        <p className="eyebrow mb-5 !text-taupe">The New Season</p>
        <SplitHeading text="Redefine Your Everyday Elegance" className="h-display text-5xl sm:text-6xl lg:text-8xl max-w-4xl mx-auto" />
        <Reveal delay={0.3}><Link href="/shop" className="btn btn-outline mt-10">Shop the Collection</Link></Reveal>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  ["The Boski has a beautiful drape and a lovely sheen. Exactly what I was looking for.", "Sample Customer A", "Lahore"],
  ["Soft, breathable cotton and super-quick service on WhatsApp. Highly recommended.", "Sample Customer B", "Karachi"],
  ["The khaddar feels rich and warm. Packaging was neat and delivery was on time.", "Sample Customer C", "Islamabad"],
];
export function Testimonials() {
  return (
    <section className="bg-stone/10 py-20 lg:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Testimonials" title="Words from Our Clients" />
        <Reveal stagger={0.12} className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map(([q, n, c]) => (
            <figure key={n} className="bg-smoke border border-taupe/40 p-8">
              <span className="font-serif text-6xl text-bordeaux leading-none">&ldquo;</span>
              <blockquote className="font-serif text-xl leading-relaxed -mt-3">{q}</blockquote>
              <figcaption className="mt-6 text-sm"><span className="font-medium">{n}</span> <span className="text-stone">· {c}</span></figcaption>
            </figure>
          ))}
        </Reveal>
        <p className="text-center text-xs text-stone mt-8 tracking-wide">Demo content – sample testimonials shown until real customer reviews are available.</p>
      </div>
    </section>
  );
}
