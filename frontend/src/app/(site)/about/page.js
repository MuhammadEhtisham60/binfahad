import Link from "next/link";
import PageBanner from "@/components/layout/PageBanner";
import Img from "@/components/ui/Img";
import { Reveal, ImageReveal, SplitHeading } from "@/components/animation/Motion";
import { FounderAbout } from "@/components/home/Founder";
import { SectionHead } from "@/components/home/Sections";
import { fetchCategories } from "@/lib/backend-api";
import { Gem, Layers, Sparkles, HeartHandshake, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "About Us – The Story of BinFahad Fabric's",
  description: "Discover BinFahad Fabric's – premium men's unstitched fabrics, founded by Fahad Afzal. Where timeless tradition meets refined elegance.",
  alternates: { canonical: "/about" },
};

const COMMIT = [
  [Gem, "Carefully Selected Fabrics"], [ShieldCheck, "Quality-Focused Collections"], [Layers, "Premium Textures"],
  [HeartHandshake, "Customer Satisfaction"], [Sparkles, "Reliable Service"],
];

export default async function AboutPage() {
  const categories = (await fetchCategories()).slice(0, 4);
  return (
    <>
      <PageBanner eyebrow="About Us" title="THE STORY OF BINFAHAD FABRIC'S" subtitle="Where Timeless Tradition Meets Refined Elegance." image="/images/story.jpg" />

      <section className="bg-smoke py-20 lg:py-32">
        <div className="container-x max-w-4xl text-center">
          <p className="eyebrow mb-5">Who We Are</p>
          <Reveal><p className="font-serif text-2xl sm:text-4xl leading-snug">
            BinFahad Fabric&apos;s is dedicated to bringing premium men&apos;s unstitched fabrics to customers who appreciate quality, comfort, and timeless elegance. Our collections are inspired by the sophistication of traditional menswear and the needs of the modern gentleman.
          </p></Reveal>
        </div>
      </section>

      <section className="bg-ink text-smoke">
        <div className="container-x grid md:grid-cols-2">
          {[["Our Vision", "To become a trusted name in premium men's fabrics by delivering quality, elegance, and exceptional customer experiences."],
            ["Our Mission", "To make carefully selected men's fabrics accessible to customers who value quality, comfort, and sophisticated style."]].map(([t, d], i) => (
            <Reveal key={t} className={`py-16 lg:py-24 ${i === 0 ? "md:pr-16 md:border-r border-taupe/30" : "md:pl-16 border-t md:border-t-0 border-taupe/30"}`}>
              <p className="eyebrow mb-4">0{i + 1}</p>
              <h2 className="h-display text-4xl lg:text-5xl mb-6">{t}</h2>
              <p className="text-smoke/75 text-lg leading-relaxed">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-smoke py-20 lg:py-32">
        <div className="container-x">
          <SectionHead eyebrow="Our Commitment" title="Our Commitment to Quality" />
          <Reveal stagger={0.1} className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {COMMIT.map(([Icon, t]) => (
              <div key={t} className="border border-taupe/50 p-6 lg:p-8 text-center hover:border-bordeaux transition-colors">
                <Icon className="mx-auto text-bordeaux mb-5" strokeWidth={1.2} size={34} />
                <h3 className="font-serif text-xl">{t}</h3>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="bg-stone/10 py-20 lg:py-32">
        <div className="container-x">
          <SectionHead eyebrow="Our Collections" title="Four Signature Fabrics" />
          <Reveal stagger={0.1} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="group block">
                <div className="relative aspect-[4/5] img-zoom"><Img src={c.image} alt={`${c.name} fabric`} sizes="(max-width:640px) 100vw, 25vw" /></div>
                <h3 className="font-serif text-2xl mt-4 group-hover:text-bordeaux transition-colors">{c.name}</h3>
                <p className="text-sm text-stone line-clamp-2">{c.description}</p>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      <FounderAbout />
    </>
  );
}
