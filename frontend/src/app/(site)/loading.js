export default function Loading() {
  return (
    <div className="min-h-screen bg-smoke pt-40 container-x" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-12 w-64 mb-10" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}</div>
    </div>
  );
}
