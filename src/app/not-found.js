import Link from "next/link";

export default function NotFound() {
  return (
    <section className="bg-ink text-smoke min-h-screen grid place-items-center text-center px-6">
      <div>
        <p className="eyebrow mb-4">Error 404</p>
        <h1 className="h-display text-6xl sm:text-8xl">Page Not Found</h1>
        <p className="text-smoke/70 mt-5 mb-10">The page you are looking for doesn&apos;t exist or has moved.</p>
        <Link href="/" className="btn btn-primary">Return Home</Link>
      </div>
    </section>
  );
}
