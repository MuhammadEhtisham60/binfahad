"use client";
import { useState } from "react";
import { validEmail } from "@/lib/validation";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", msg: "" });

  async function submit(e) {
    e.preventDefault();
    if (!validEmail(email)) return setState({ status: "error", msg: "Please enter a valid email address." });
    setState({ status: "loading", msg: "" });
    try {
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setEmail("");
      setState({ status: "ok", msg: d.message });
    } catch (err) {
      setState({ status: "error", msg: err.message || "Something went wrong. Please try again." });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="nl-email" className="sr-only">Email address</label>
        <input id="nl-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address"
          className="field flex-1 !bg-ink/40 !border-taupe/40 text-smoke placeholder:text-taupe/60 focus:!border-taupe" />
        <button className="btn btn-primary" disabled={state.status === "loading"}>{state.status === "loading" ? "Subscribing…" : "Subscribe"}</button>
      </div>
      <p role="status" className={`mt-3 text-sm min-h-5 ${state.status === "error" ? "text-red-300" : "text-taupe"}`}>{state.msg}</p>
    </form>
  );
}
