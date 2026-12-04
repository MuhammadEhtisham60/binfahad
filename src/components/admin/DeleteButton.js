"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useDialog } from "@/components/ui/DialogProvider";

export default function DeleteButton({ url, label = "item", onDeleted }) {
  const router = useRouter();
  const dialog = useDialog();
  const [busy, setBusy] = useState(false);

  async function handle() {
    const ok = await dialog.confirm({
      title: `Delete ${label}`,
      message: `Are you sure you want to permanently delete "${label}"? This action cannot be undone.`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await fetch(url, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        await dialog.alert({ title: "Unable to Delete", message: d.error || `Failed to delete ${label}.`, tone: "danger" });
        setBusy(false);
        return;
      }
      if (onDeleted) onDeleted();
      else router.refresh();
    } catch {
      await dialog.alert({ title: "Network Error", message: "A network error occurred while deleting. Please try again.", tone: "danger" });
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={handle} disabled={busy} aria-label={`Delete ${label}`}
      className="p-2 text-stone hover:text-bordeaux disabled:opacity-40 transition-colors">
      <Trash2 size={16} />
    </button>
  );
}
