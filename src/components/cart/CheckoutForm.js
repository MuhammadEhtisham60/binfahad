"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Img from "@/components/ui/Img";
import { useCart } from "@/context/CartContext";
import { validateCheckout } from "@/lib/validation";
import { formatPKR } from "@/lib/format";
import { OrderTotals } from "./CartView";

const empty = { name: "", phone: "", whatsapp: "", address: "", city: "", postal: "", notes: "" };

function Field({ id, label, error, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}{optional && <span className="normal-case tracking-normal"> (optional)</span>}</label>
      {children}
      {error && <p id={`${id}-err`} role="alert" className="text-sm text-[#b3261e] mt-1">{error}</p>}
    </div>
  );
}

export default function CheckoutForm() {
  const { items, ready, subtotal, delivery, total, clear } = useCart();
  const router = useRouter();
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const on = (k) => (e) => { setV((s) => ({ ...s, [k]: e.target.value })); if (errors[k]) setErrors((s) => ({ ...s, [k]: undefined })); };
  const cls = (k) => `field ${errors[k] ? "field-error" : ""}`;
  const aria = (k) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });

  async function submit(e) {
    e.preventDefault();
    setServerError("");
    const errs = validateCheckout(v);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(Object.keys(errs)[0])?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch("/api/orders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ customer: v, notes: v.notes, items: items.map((i) => ({ id: i.id, color: i.color, qty: i.qty })) }),
      });
      const d = await r.json();
      if (!r.ok) {
        if (d.errors) setErrors(d.errors);
        throw new Error(d.error || "Could not place your order.");
      }
      localStorage.setItem("fa-last-order", JSON.stringify({ ...d.order, customer: { ...v }, notes: v.notes, createdAt: Date.now() }));
      clear();
      router.push("/order/success");
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  }

  if (!ready) return <div className="skeleton h-96" aria-busy="true" />;
  if (!items.length)
    return (
      <div className="text-center py-24 border border-dashed border-taupe/50">
        <h2 className="font-serif text-4xl">Your bag is empty</h2>
        <p className="text-stone mt-3 mb-8">Add some fabrics before checking out.</p>
        <Link href="/shop" className="btn btn-primary">Browse Fabrics</Link>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="grid lg:grid-cols-[1.4fr_1fr] gap-12 lg:gap-16">
      <div className="space-y-6">
        <h2 className="font-serif text-3xl">Delivery Details</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2"><Field id="name" label="Full Name" error={errors.name}><input id="name" autoComplete="name" className={cls("name")} value={v.name} onChange={on("name")} {...aria("name")} /></Field></div>
          <Field id="phone" label="Phone Number" error={errors.phone}><input id="phone" inputMode="tel" autoComplete="tel" placeholder="03XXXXXXXXX" className={cls("phone")} value={v.phone} onChange={on("phone")} {...aria("phone")} /></Field>
          <Field id="whatsapp" label="WhatsApp Number" error={errors.whatsapp}><input id="whatsapp" inputMode="tel" placeholder="03XXXXXXXXX" className={cls("whatsapp")} value={v.whatsapp} onChange={on("whatsapp")} {...aria("whatsapp")} /></Field>
          <div className="sm:col-span-2"><Field id="address" label="Complete Delivery Address" error={errors.address}><textarea id="address" rows={3} autoComplete="street-address" className={cls("address")} value={v.address} onChange={on("address")} {...aria("address")} /></Field></div>
          <Field id="city" label="City" error={errors.city}><input id="city" autoComplete="address-level2" className={cls("city")} value={v.city} onChange={on("city")} {...aria("city")} /></Field>
          <Field id="postal" label="Postal Code" optional error={errors.postal}><input id="postal" inputMode="numeric" autoComplete="postal-code" className={cls("postal")} value={v.postal} onChange={on("postal")} {...aria("postal")} /></Field>
          <div className="sm:col-span-2"><Field id="notes" label="Additional Order Notes" optional error={errors.notes}><textarea id="notes" rows={3} className={cls("notes")} value={v.notes} onChange={on("notes")} {...aria("notes")} /></Field></div>
        </div>
        <p className="text-sm text-stone border-l-2 border-bordeaux pl-4">Payment is arranged directly with us on WhatsApp after your order is placed. Your order is only submitted once you send the WhatsApp message in the next step.</p>
      </div>

      <aside className="bg-ink text-smoke p-8 self-start lg:sticky lg:top-28 [&_dt]:text-smoke/70">
        <h2 className="font-serif text-3xl mb-6">Order Summary</h2>
        <ul className="divide-y divide-taupe/20 mb-6">
          {items.map((i) => (
            <li key={i.lid} className="flex gap-4 py-4">
              <div className="relative w-16 aspect-[4/5] shrink-0 bg-stone/20"><Img src={i.image} alt="" sizes="64px" /></div>
              <div className="flex-1 text-sm">
                <p className="font-serif text-lg leading-tight">{i.name}</p>
                <p className="text-smoke/60 text-xs">{i.quality}{i.color && ` · ${i.color}`}</p>
                <p className="text-smoke/80 mt-1">{i.qty} × {formatPKR(i.price)}</p>
              </div>
              <p className="text-sm">{formatPKR(i.qty * i.price)}</p>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={subtotal} delivery={delivery} total={total} />
        {serverError && <p role="alert" className="mt-5 text-sm bg-red-950/60 border border-red-400/40 p-3 text-red-200">{serverError}</p>}
        <button className="btn btn-primary w-full mt-6" disabled={submitting}>{submitting ? "Placing order…" : "Place Order"}</button>
        <Link href="/cart" className="block text-center text-xs tracking-widest uppercase text-taupe mt-4 link-underline w-fit mx-auto">Edit Bag</Link>
      </aside>
    </form>
  );
}
