import Link from "next/link";

export default function Logo({ className = "", href = "/" }) {
  return (
    <Link href={href} aria-label="FA Fabric's home" className={`inline-flex flex-col leading-none ${className}`}>
      <span className="font-logo font-bold text-2xl sm:text-4xl tracking-[0.06em] text-smoke">FA Fabric&apos;s</span>
      <span className="hidden sm:block font-sans text-[0.62rem] tracking-[0.26em] uppercase text-taupe mt-0.5">
        Premium fabric quality
      </span>
    </Link>
  );
}
