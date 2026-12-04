"use client";
import { useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { LogOut, MapPin, Package, Heart, User } from "lucide-react";
import { logoutAuth } from "@/store/authSlice";
import { useAddAddressMutation, useGetAddressesQuery, useGetMyOrdersQuery, useGetWishlistQuery, useRemoveWishlistMutation } from "@/store/api";
import { formatPKR } from "@/lib/format";

export default function CustomerAccountPage() {
  const dispatch = useDispatch();
  const { access, user, customer, hydrated } = useSelector((s) => s.auth);
  const [tab, setTab] = useState("orders");
  const [addr, setAddr] = useState({ label: "Home", address: "", city: "" });

  const { data: orders = [] } = useGetMyOrdersQuery(undefined, { skip: !access });
  const { data: addresses = [] } = useGetAddressesQuery(undefined, { skip: !access });
  const { data: wishlist = [] } = useGetWishlistQuery(undefined, { skip: !access });
  const [addAddress] = useAddAddressMutation();
  const [removeWish] = useRemoveWishlistMutation();

  if (!hydrated) return <section className="pt-40 pb-24 container-x"><div className="skeleton h-64" /></section>;
  if (!access) {
    return (
      <section className="bg-smoke pt-40 pb-24 text-center min-h-[75vh]">
        <div className="container-x max-w-md mx-auto">
          <h1 className="font-serif text-5xl mb-4">My Account</h1>
          <p className="text-stone mb-8">Sign in to view your order history, track deliveries, manage addresses, and save your wishlist.</p>
          <div className="flex gap-4 justify-center">
            <Link href="/account/login" className="btn btn-primary">Sign In</Link>
            <Link href="/account/register" className="btn btn-outline-dark">Register</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-smoke pt-36 pb-24 min-h-[80vh]">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-taupe/40 pb-6 mb-10">
          <div>
            <p className="eyebrow mb-2">Customer Portal</p>
            <h1 className="font-serif text-5xl">{user?.full_name || customer?.full_name}</h1>
            <p className="text-sm text-stone mt-1">{user?.email} · {customer?.phone || user?.phone}</p>
          </div>
          <div className="flex gap-3">
            {user?.is_staff_member && <Link href="/admin" className="btn btn-primary !py-2.5">Open ERP Backoffice</Link>}
            <button onClick={() => dispatch(logoutAuth())} className="btn btn-outline-dark !py-2.5"><LogOut size={15} /> Sign Out</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {[["orders", "Orders & Tracking", Package], ["wishlist", "Wishlist", Heart], ["addresses", "Addresses", MapPin], ["profile", "Profile", User]].map(([id, lbl, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`px-4 py-2.5 text-xs uppercase tracking-widest border flex items-center gap-2 ${tab === id ? "bg-bordeaux text-smoke border-bordeaux" : "border-taupe/50 text-ink hover:border-bordeaux"}`}>
              <Icon size={14} /> {lbl}
            </button>
          ))}
        </div>

        {tab === "orders" && (
          <div className="space-y-4">
            {!orders.length && <p className="text-stone py-12 border border-dashed border-taupe/50 text-center">You haven&apos;t placed any orders yet.</p>}
            {orders.map((o) => (
              <div key={o.id} className="bg-white border border-taupe/40 p-6">
                <div className="flex flex-wrap justify-between gap-4 pb-4 border-b border-taupe/30">
                  <div>
                    <p className="font-serif text-2xl">{o.order_no}</p>
                    <p className="text-xs text-stone">{new Date(o.created_at).toLocaleString()} · {o.payment_method.toUpperCase()} ({o.payment_status})</p>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 text-xs uppercase tracking-widest bg-ink text-smoke">{o.status}</span>
                    <p className="font-medium mt-2">{formatPKR(o.total_amount)}</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-1 text-sm text-stone">
                  {(o.items || []).map((it) => <li key={it.id}>{it.quantity}× {it.product_name} ({it.color_name || it.variety}) — {formatPKR(it.line_total)}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}

        {tab === "wishlist" && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {!wishlist.length && <p className="text-stone col-span-full py-12 border border-dashed border-taupe/50 text-center">Your wishlist is empty.</p>}
            {wishlist.map((p) => (
              <div key={p.id} className="bg-white border border-taupe/40 p-4 flex flex-col justify-between">
                <div>
                  <Link href={`/product/${p.slug}`} className="font-serif text-xl hover:text-bordeaux">{p.name}</Link>
                  <p className="text-sm text-stone mt-1">{formatPKR(p.effective_price || p.sale_price)}</p>
                </div>
                <div className="flex gap-2 mt-4">
                  <Link href={`/product/${p.slug}`} className="btn btn-primary !py-2 !px-3 flex-1 text-[0.68rem]">View</Link>
                  <button onClick={() => removeWish(p.id)} className="btn btn-outline-dark !py-2 !px-3 text-[0.68rem]">Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "addresses" && (
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              {addresses.map((a) => (
                <div key={a.id} className="bg-white border border-taupe/40 p-5 text-sm">
                  <p className="font-medium">{a.label} {a.is_default && <span className="text-xs text-bordeaux">(Default)</span>}</p>
                  <p className="text-stone mt-1">{a.address}, {a.city}</p>
                </div>
              ))}
              {!addresses.length && <p className="text-stone">No saved addresses yet.</p>}
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); await addAddress({ ...addr, is_default: true }); setAddr({ label: "Home", address: "", city: "" }); }}
              className="bg-white border border-taupe/40 p-6 space-y-4">
              <h2 className="font-serif text-2xl">Add New Address</h2>
              <input placeholder="Label (Home / Office)" className="field" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} required />
              <textarea placeholder="Complete street address" rows={2} className="field" value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} required />
              <input placeholder="City" className="field" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} required />
              <button className="btn btn-primary">Save Address</button>
            </form>
          </div>
        )}

        {tab === "profile" && (
          <div className="bg-white border border-taupe/40 p-6 max-w-lg text-sm space-y-2">
            <p><span className="text-stone">Name:</span> {user?.full_name}</p>
            <p><span className="text-stone">Email:</span> {user?.email}</p>
            <p><span className="text-stone">Phone:</span> {customer?.phone || user?.phone}</p>
            <p><span className="text-stone">WhatsApp:</span> {customer?.whatsapp || user?.whatsapp}</p>
            <p><span className="text-stone">City:</span> {customer?.city || "—"}</p>
          </div>
        )}
      </div>
    </section>
  );
}
