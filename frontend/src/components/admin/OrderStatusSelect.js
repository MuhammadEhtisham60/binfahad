"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { site } from "@/config/site";

export default function OrderStatusSelect({ orderId, current }) {
  const router = useRouter();
  const [status, setStatus] = useState(current);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function onChange(next) {
    setStatus(next);
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Update failed");
      setMsg("Status updated");
      router.refresh();
    } catch (e) {
      setMsg(e.message);
      setStatus(current);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="label" htmlFor="order-status">Update Order Status</label>
      <select id="order-status" disabled={busy} value={status} onChange={(e) => onChange(e.target.value)}
        className="field bg-white capitalize">
        {site.statuses.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {msg && <p className="text-xs text-stone">{msg}</p>}
      <p className="text-xs text-stone/80">
        Moving an order from Pending to Confirmed automatically deducts item stock. Cancelling restores stock.
      </p>
    </div>
  );
}
