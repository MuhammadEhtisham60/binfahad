"use client";

export default function Error({ reset }) {
  return (
    <section className="bg-ink text-smoke min-h-screen grid place-items-center text-center px-6">
      <div>
        <p className="eyebrow mb-4">Something went wrong</p>
        <h1 className="h-display text-5xl sm:text-7xl">We hit a snag</h1>
        <p className="text-smoke/70 mt-5 mb-10">Please try again, or contact us on WhatsApp if the problem continues.</p>
        <button onClick={reset} className="btn btn-primary">Try Again</button>
      </div>
    </section>
  );
}
