import Img from "@/components/ui/Img";
import { SplitHeading } from "@/components/animation/Motion";

export default function PageBanner({ eyebrow, title, subtitle, image = "/images/hero.jpg", short = false }) {
  return (
    <section className={`relative bg-ink text-smoke overflow-hidden -mt-[33px] sm:-mt-[37px] pt-40 ${short ? "pb-16" : "pb-24 lg:pb-32"} ${short ? "" : "lg:pt-52"}`}>
      <div className="absolute inset-0"><Img src={image} alt="" priority sizes="100vw" className="opacity-50" /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/80" />
      <div className="container-x relative text-center">
        {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
        <SplitHeading as="h1" text={title} onLoad className="h-display text-5xl sm:text-6xl lg:text-8xl max-w-5xl mx-auto" />
        {subtitle && <p className="mt-6 max-w-2xl mx-auto text-smoke/75 text-lg leading-relaxed font-serif italic">{subtitle}</p>}
      </div>
    </section>
  );
}
