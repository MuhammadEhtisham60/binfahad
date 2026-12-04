"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export default function DeleteButton({ url, label = "item", onDeleted }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handle() {
    if (!confirm(`Are you sure you want to delete this ${label}?`)) return;
    setBusy(true);
    try {
      const r = await fetch(url, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        alert(d.error || `Failed to delete ${label}`);
        setBusy(false);
        return;
      }
      if (onDeleted) onDeleted();
      else router.refresh();
    } catch {
      alert("Network error while deleting.");
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={handle} disabled={busy} aria-label={`Delete ${label}`}
      className="p-2 text-stone hover:text-red-700 disabled:opacity-40 transition-colors">
      <Trash2 size={16} />
    </button>
  );
}
