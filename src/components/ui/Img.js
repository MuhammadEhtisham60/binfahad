import Image from "next/image";

// Wrapper around next/image: admin-uploaded files (/api/files/*) skip the optimizer.
export default function Img({ src, alt, sizes = "(max-width:768px) 100vw, 50vw", className = "", priority = false, ...rest }) {
  if (!src) return <div className={`absolute inset-0 bg-stone/20 ${className}`} aria-hidden />;
  return (
    <Image src={src} alt={alt || ""} fill sizes={sizes} priority={priority} className={`object-cover ${className}`}
      unoptimized={src.startsWith("/api/files/")} {...rest} />
  );
}
