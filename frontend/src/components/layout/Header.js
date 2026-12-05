"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, ShoppingBag, Menu, X, User } from "lucide-react";
import Logo from "./Logo";
import { useCart } from "@/context/CartContext";

// Pages whose top area is light -> header must be solid from the start.
const LIGHT_TOP = ["/cart", "/checkout", "/product", "/contact", "/privacy-policy", "/terms-and-conditions", "/return-exchange-policy", "/order", "/account"];

export default function Header({ categories }) {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");

  const lightTop = LIGHT_TOP.some((p) => pathname.startsWith(p));
  const solid = scrolled || lightTop || open;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setOpen(false); setSearching(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    window.__lenis?.[open ? "stop" : "start"]();
    return () => { document.body.style.overflow = ""; window.__lenis?.start(); };
  }, [open]);

  const links = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
    ...categories.map((c) => ({ href: `/collections/${c.slug}`, label: c.name })),
    { href: "/about", label: "About Us" },
    { href: "/contact", label: "Contact" },
  ];
  const active = (h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(h + "/"));

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header
      className={`fixed top-[33px] sm:top-[37px] inset-x-0 z-40 transition-all duration-500 text-smoke ${
        solid ? "bg-ink/95 backdrop-blur-md border-b border-taupe/20 !top-0 sm:!top-0" : "bg-transparent"
      }`}
      style={!solid ? undefined : undefined}
    >
      <div className="container-x flex items-center justify-between h-[72px] lg:h-[84px] gap-6">
        <Logo />
        <nav aria-label="Primary" className="hidden xl:flex items-center gap-7">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`link-underline text-[0.72rem] tracking-[0.2em] uppercase py-2 ${active(l.href) ? "text-taupe" : "text-smoke/90 hover:text-taupe"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <button aria-label="Search" onClick={() => setSearching((s) => !s)} className="p-3 hover:text-taupe transition-colors"><Search size={20} strokeWidth={1.5} /></button>
          <Link href="/account" aria-label="Account" className="p-3 hover:text-taupe transition-colors"><User size={20} strokeWidth={1.5} /></Link>
          <Link href="/cart" aria-label={`Shopping bag, ${count} items`} className="p-3 hover:text-taupe transition-colors relative">
            <ShoppingBag size={20} strokeWidth={1.5} />
            {count > 0 && <span className="absolute top-1 right-0 bg-bordeaux text-smoke text-[0.6rem] min-w-[18px] h-[18px] grid place-items-center rounded-full px-1">{count}</span>}
          </Link>
          <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="xl:hidden p-3">
            {open ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className={`overflow-hidden transition-[max-height] duration-500 bg-ink border-t border-taupe/20 ${searching ? "max-h-24" : "max-h-0"}`}>
        <form onSubmit={submit} className="container-x py-4 flex gap-3" role="search">
          <input autoFocus={searching} tabIndex={searching ? 0 : -1} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fabrics, e.g. Boski, Khaddar…" aria-label="Search products"
            className="flex-1 bg-transparent border-b border-taupe/50 py-2 text-smoke placeholder:text-taupe/60 focus:outline-none focus:border-taupe" />
          <button className="btn btn-primary !py-2" tabIndex={searching ? 0 : -1}>Search</button>
        </form>
      </div>

      {/* Mobile drawer */}
      <div className={`xl:hidden fixed inset-x-0 top-[72px] bottom-0 bg-ink transition-transform duration-500 ${open ? "translate-x-0" : "translate-x-full"}`} aria-hidden={!open}>
        <nav aria-label="Mobile" className="container-x py-10 flex flex-col overflow-y-auto sidebar-scroll h-full">
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} tabIndex={open ? 0 : -1}
              className={`font-serif text-4xl py-3 border-b border-taupe/15 ${active(l.href) ? "text-taupe" : "text-smoke"}`}
              style={{ transitionDelay: `${open ? i * 40 : 0}ms` }}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
