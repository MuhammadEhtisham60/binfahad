"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartToast() {
  const { toast } = useCart();
  return (
    <div role="status" aria-live="polite"
      className={`fixed left-1/2 -translate-x-1/2 bottom-24 z-50 bg-ink text-smoke border border-taupe/40 px-5 py-3 text-sm flex items-center gap-4 transition-all duration-500 ${toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}>
      <Check size={16} className="text-taupe" /> <span>{toast}</span>
      <Link href="/cart" className="text-taupe uppercase tracking-widest text-xs link-underline">View Bag</Link>
    </div>
  );
}
