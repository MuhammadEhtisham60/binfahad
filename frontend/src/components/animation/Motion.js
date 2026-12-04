"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scroll reveal for a block. `stagger` animates direct children instead. */
export function Reveal({ children, className = "", as: Tag = "div", y = 40, delay = 0, stagger = 0, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced()) return;
    const el = ref.current;
    const ctx = gsap.context(() => {
      const targets = stagger ? el.children : el;
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y },
        { autoAlpha: 1, y: 0, duration: 1, delay, ease: "power3.out", stagger,
          scrollTrigger: { trigger: el, start: "top 88%", once: true } }
      );
    }, el);
    return () => ctx.revert();
  }, [y, delay, stagger]);
  return <Tag ref={ref} className={className} data-reveal-wrap {...rest}>{children}</Tag>;
}

/** Image reveal + inner parallax. Parent needs fixed aspect ratio to avoid layout shift. */
export function ImageReveal({ children, className = "", parallax = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced()) return;
    const el = ref.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0.01, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 1.1,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: el, start: "top 95%", once: true, invalidateOnRefresh: true },
        }
      );
      const inner = el.querySelector("[data-parallax]");
      if (inner && parallax && !window.matchMedia("(pointer: coarse)").matches) {
        gsap.fromTo(inner, { yPercent: -parallax }, { yPercent: parallax, ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
      }
    }, el);
    return () => ctx.revert();
  }, [parallax]);
  return <div ref={ref} className={`overflow-hidden ${className}`}>{children}</div>;
}

/** Heading with word-by-word masked entrance. Plain text only. */
export function SplitHeading({ text, as: Tag = "h2", className = "", delay = 0, onLoad = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced()) return;
    const el = ref.current;
    const ctx = gsap.context(() => {
      const words = el.querySelectorAll("[data-w]");
      const vars = { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.07, delay };
      if (!onLoad) vars.scrollTrigger = { trigger: el, start: "top 88%", once: true };
      gsap.fromTo(words, { yPercent: 110 }, vars);
    }, el);
    return () => ctx.revert();
  }, [delay, onLoad]);
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]">
          <span data-w className="inline-block">{w}{"\u00A0"}</span>
        </span>
      ))}
    </Tag>
  );
}

/** Simple parallax wrapper for an inner element. */
export function Parallax({ children, className = "", amount = 12 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced() || window.matchMedia("(pointer: coarse)").matches) return;
    const el = ref.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { yPercent: -amount }, { yPercent: amount, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, [amount]);
  return <div ref={ref} className={className}>{children}</div>;
}
