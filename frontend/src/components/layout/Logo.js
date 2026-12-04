import Link from "next/link";

export default function Logo({ className = "", href = "/" }) {
  return (
    <Link href={href} aria-label="FA Fabric's home" className={`inline-flex flex-col leading-none ${className}`}>
      <span className="font-logo text-3xl sm:text-5xl tracking-wide font-normal text-smoke">FA Fabric&apos;s</span>
      <span className="hidden sm:block font-sans text-[0.62rem] tracking-[0.26em] uppercase text-taupe mt-0.5">
        Premium fabric quality
      </span>
    </Link>
  );
}
