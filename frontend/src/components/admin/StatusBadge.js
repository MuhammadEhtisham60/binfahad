const C = { pending: "bg-amber-100 text-amber-900", confirmed: "bg-blue-100 text-blue-900", processing: "bg-indigo-100 text-indigo-900", dispatched: "bg-purple-100 text-purple-900", delivered: "bg-green-100 text-green-900", cancelled: "bg-red-100 text-red-900" };
export default function StatusBadge({ status }) {
  return <span className={`px-2.5 py-1 text-[0.68rem] uppercase tracking-widest ${C[status] || ""}`}>{status}</span>;
}
