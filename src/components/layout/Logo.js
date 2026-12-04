import Link from "next/link";
import { site } from "@/config/site";

export default function Logo({ className = "" }) {
  return (
    <Link href="/" aria-label={`${site.name} home`} className={`inline-flex flex-col leading-none ${className}`}>
      <span className="font-serif text-2xl sm:text-3xl tracking-[0.18em] font-semibold">FA FABRIC&apos;S</span>
      <span className="text-[0.55rem] tracking-[0.5em] mt-1 text-taupe uppercase">Unstitched · Est. Distinction</span>
    </Link>
  );
}
