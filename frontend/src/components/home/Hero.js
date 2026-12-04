"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import Img from "@/components/ui/Img";
import { heroSlides, HERO_SLIDE_INTERVAL_MS } from "@/config/hero";

export default function Hero() {
  const root = useRef(null);
  const slideRefs = useRef([]);
  const imgRefs = useRef([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const prevRef = useRef(0);
  const zoomTweenRef = useRef(null);

  // Initial hero text & curtain entrance + desktop scroll parallax (preserves existing choreography)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.fromTo(
        "[data-hero-stage]",
        { clipPath: "inset(0 0 0 100%)", scale: 1.12 },
        { clipPath: "inset(0 0 0 0%)", scale: 1, duration: 1.6, ease: "power4.inOut" }
      )
        .fromTo("[data-hero-eyebrow]", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9 }, "-=1")
        .fromTo("[data-hero-word]", { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.1 }, "-=0.8")
        .fromTo("[data-hero-sub]", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.15 }, "-=0.7")
        .fromTo("[data-hero-btn]", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.12 }, "-=0.6");

      if (!window.matchMedia("(pointer: coarse)").matches) {
        gsap.to("[data-hero-bg]", {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
        });
      }
    }, root);
    return () => ctx.revert();
  }, []);

  // GSAP crossfade + subtle cinematic zoom-in whenever the active slide changes
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prevIdx = prevRef.current;
    const nextEl = slideRefs.current[active];
    const prevEl = slideRefs.current[prevIdx];
    const nextImg = imgRefs.current[active];

    if (zoomTweenRef.current) {
      zoomTweenRef.current.kill();
      zoomTweenRef.current = null;
    }

    if (prevIdx !== active) {
      if (prevEl) {
        gsap.set(prevEl, { zIndex: 1 });
        gsap.to(prevEl, { autoAlpha: 0, duration: reduce ? 0.01 : 1.35, ease: "power2.inOut" });
      }
      if (nextEl) {
        gsap.set(nextEl, { zIndex: 2 });
        gsap.fromTo(nextEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0.01 : 1.35, ease: "power2.inOut" });
      }
      prevRef.current = active;
    } else if (nextEl) {
      gsap.set(nextEl, { autoAlpha: 1, zIndex: 2 });
    }

    if (!reduce && nextImg) {
      zoomTweenRef.current = gsap.fromTo(
        nextImg,
        { scale: 1.0 },
        { scale: 1.07, duration: HERO_SLIDE_INTERVAL_MS / 1000 + 1.4, ease: "none" }
      );
    }

    return () => {
      if (zoomTweenRef.current) {
        zoomTweenRef.current.kill();
        zoomTweenRef.current = null;
      }
    };
  }, [active]);

  // Automatic slide advancement every 5.5s, paused during user interaction or hidden tab
  useEffect(() => {
    if (paused || heroSlides.length <= 1) return;
    const id = setInterval(() => {
      if (!document.hidden) {
        setActive((cur) => (cur + 1) % heroSlides.length);
      }
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused]);

  const selectSlide = useCallback((idx) => {
    setActive(idx);
    setPaused(true);
  }, []);

  // Resume auto-play gently 8s after manual selection if user isn't hovering controls
  useEffect(() => {
    if (!paused) return;
    const t = setTimeout(() => setPaused(false), 8000);
    return () => clearTimeout(t);
  }, [paused, active]);

  const words = ["THE", "ART", "OF", "FINE", "FABRICS"];

  return (
    <section
      ref={root}
      aria-label="BinFahad Fabric's showcase"
      className="relative min-h-[94svh] sm:min-h-[100svh] bg-ink text-smoke overflow-hidden flex items-end -mt-[33px] sm:-mt-[37px] pt-[46svh] sm:pt-40"
    >
      {/* Background slider stage — on mobile occupies top 68% cleanly so the subject is never hidden behind text */}
      <div data-hero-stage className="absolute inset-x-0 top-0 h-[68svh] sm:h-auto sm:inset-0">
        <div data-hero-bg className="absolute inset-0 md:-top-[8%] md:-bottom-[8%]">
          {heroSlides.map((slide, i) => (
            <div
              key={slide.id}
              ref={(el) => { slideRefs.current[i] = el; }}
              aria-hidden={i !== active}
              className="absolute inset-0"
              style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden", zIndex: i === 0 ? 2 : 0 }}
            >
              <div ref={(el) => { imgRefs.current[i] = el; }} className="absolute inset-0 will-change-transform">
                <Img
                  src={slide.src}
                  alt={slide.alt}
                  priority={i === 0}
                  sizes="100vw"
                  className={slide.objectPosition || "object-center sm:object-right"}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Mobile: clean top-to-bottom fade into solid ink below; Desktop: left-to-right readability gradient */}
        <div className="absolute inset-0 z-[3] bg-gradient-to-b from-ink/55 via-transparent to-ink sm:bg-gradient-to-r sm:from-ink/95 sm:via-[#1c1410]/65 sm:to-transparent pointer-events-none" />
        <div className="hidden sm:block absolute inset-0 z-[3] bg-gradient-to-t from-ink/90 via-transparent to-ink/35 pointer-events-none" />
      </div>

      {/* Stationary foreground editorial copy & CTAs */}
      <div className="container-x relative z-10 pb-10 sm:pb-20 lg:pb-28">
        <p data-hero-eyebrow className="eyebrow no-js-hide mb-3 sm:mb-6">Premium Men&apos;s Unstitched Fabrics</p>
        <h1 className="h-display text-[clamp(2.35rem,8.5vw,8.5rem)] max-w-5xl" aria-label="The Art of Fine Fabrics">
          {words.map((w, i) => (
            <span
              key={i}
              aria-hidden
              className={`inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em] mr-[0.25em] ${
                w === "FINE" || w === "FABRICS" ? "text-taupe" : ""
              }`}
            >
              <span data-hero-word className="inline-block">{w}</span>
            </span>
          ))}
        </h1>
        <p data-hero-sub className="font-serif italic text-xl sm:text-3xl mt-4 sm:mt-8 text-smoke/95 no-js-hide">
          &ldquo;Crafted for Those Who Appreciate Distinction.&rdquo;
        </p>
        <p data-hero-sub className="max-w-xl mt-3 sm:mt-5 text-sm sm:text-base text-smoke/70 leading-relaxed no-js-hide">
          Discover an exclusive collection of premium men&apos;s unstitched fabrics, where timeless tradition meets refined elegance.
        </p>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 sm:gap-8 mt-6 sm:mt-10">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <Link data-hero-btn href="/shop" className="btn btn-primary no-js-hide">Explore Collection</Link>
            <Link data-hero-btn href="/about" className="btn btn-outline no-js-hide">Discover Our Story</Link>
          </div>

          {/* Subtle luxury slider indicators */}
          <div
            className="flex items-center gap-3 self-start sm:self-end pb-1"
            role="tablist"
            aria-label="Hero showcase slides"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {heroSlides.map((slide, i) => {
              const isCurrent = i === active;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`View slide ${i + 1}: ${slide.label}`}
                  onClick={() => selectSlide(i)}
                  className="group py-3 px-0.5 focus-visible:outline-taupe cursor-pointer"
                >
                  <span
                    className={`block h-[2px] transition-all duration-500 ${
                      isCurrent ? "w-10 bg-taupe" : "w-5 bg-smoke/35 group-hover:bg-smoke/70"
                    }`}
                  />
                </button>
              );
            })}
            <span className="ml-2 text-[0.65rem] tracking-[0.25em] text-taupe/90 tabular-nums select-none">
              0{active + 1} / 0{heroSlides.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
