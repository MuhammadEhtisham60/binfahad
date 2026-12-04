import Link from "next/link";
import Img from "@/components/ui/Img";
import { Reveal, ImageReveal, SplitHeading } from "@/components/animation/Motion";
import { founder } from "@/config/founder";

export function FounderHome() {
  return (
    <section className="bg-smoke py-20 lg:py-32 overflow-hidden">
      <div className="container-x grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-24 items-center">
        <div className="relative max-w-md mx-auto lg:mx-0 w-full">
          <div className="absolute -top-4 -left-4 w-full h-full border border-taupe" aria-hidden />
          <ImageReveal className="relative aspect-[4/5] bg-ink" parallax={5}>
            <div data-parallax className="absolute inset-0 -top-[6%] -bottom-[6%]"><Img src={founder.image} alt={`Portrait of ${founder.name}, ${founder.position}`} sizes="(max-width:1024px) 90vw, 40vw" className="object-top" /></div>
          </ImageReveal>
        </div>
        <div>
          <p className="eyebrow mb-4">The Founder</p>
          <SplitHeading text={founder.heading} className="h-display text-4xl sm:text-5xl lg:text-6xl" />
          <Reveal delay={0.15}>
            <h3 className="font-serif text-3xl mt-8">{founder.name}</h3>
            <p className="text-[0.72rem] tracking-[0.3em] uppercase text-bordeaux mt-2">{founder.position}</p>
            <p className="mt-6 text-stone leading-relaxed text-lg max-w-xl">{founder.intro}</p>
            <p className="font-script text-5xl sm:text-6xl text-bordeaux mt-8 -rotate-2" aria-hidden>{founder.name}</p>
            <Link href="/about#founder" className="btn btn-primary mt-8">Explore Our Story</Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function FounderAbout() {
  return (
    <section id="founder" className="bg-bordeaux text-smoke py-20 lg:py-32 overflow-hidden scroll-mt-24">
      <div className="container-x grid lg:grid-cols-2 gap-12 lg:gap-24 items-center">
        <div className="relative">
          <div className="absolute top-5 left-5 w-full h-full border border-taupe/60" aria-hidden />
          <ImageReveal className="relative aspect-[4/5] bg-ink" parallax={5}>
            <div data-parallax className="absolute inset-0 -top-[6%] -bottom-[6%]"><Img src={founder.image} alt={`Portrait of ${founder.name}, ${founder.position}`} sizes="(max-width:1024px) 90vw, 45vw" className="object-top" /></div>
          </ImageReveal>
        </div>
        <div className="text-taupe">
          <p className="eyebrow mb-4">The Founder</p>
          <SplitHeading text={founder.name} as="h2" className="h-display text-6xl sm:text-7xl lg:text-8xl text-smoke" />
          <Reveal delay={0.15}>
            <p className="text-[0.72rem] tracking-[0.3em] uppercase mt-4">{founder.designation}</p>
            <div className="rule-gold my-8 max-w-xs" />
            <p className="leading-relaxed text-lg max-w-xl text-taupe">{founder.intro}</p>
            <p className="font-script text-6xl sm:text-7xl text-smoke mt-10 -rotate-2" aria-hidden>{founder.name}</p>
            <p className="text-xs tracking-[0.3em] uppercase mt-2">Founder &amp; Brand Owner</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
