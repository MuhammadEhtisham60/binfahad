"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/whatsapp";

export default function ContactForm() {
  const [v, setV] = useState({ name: "", message: "" });
  const [err, setErr] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (v.name.trim().length < 2) er.name = "Please enter your name.";
    if (v.message.trim().length < 5) er.message = "Please enter your message.";
    setErr(er);
    if (Object.keys(er).length) return;
    window.open(waLink(`Hello BinFahad Fabric's,\nMy name is ${v.name.trim()}.\n\n${v.message.trim()}`), "_blank", "noopener,noreferrer");
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div><label htmlFor="c-name" className="label">Your Name</label>
        <input id="c-name" className={`field ${err.name ? "field-error" : ""}`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        {err.name && <p role="alert" className="text-sm text-[#b3261e] mt-1">{err.name}</p>}</div>
      <div><label htmlFor="c-msg" className="label">Message</label>
        <textarea id="c-msg" rows={5} className={`field ${err.message ? "field-error" : ""}`} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} />
        {err.message && <p role="alert" className="text-sm text-[#b3261e] mt-1">{err.message}</p>}</div>
      <button className="btn btn-primary w-full sm:w-auto"><MessageCircle size={16} /> Send via WhatsApp</button>
      <p className="text-xs text-stone">Your message opens in WhatsApp so you can send it directly to our team.</p>
    </form>
  );
}
