"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [v, setV] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Login failed"); setBusy(false); return; }
    router.replace("/admin"); router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-5 w-full max-w-sm">
      <div><label className="label !text-taupe" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="username" className="field !border-taupe/40 text-smoke" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
      <div><label className="label !text-taupe" htmlFor="password">Password</label><input id="password" type="password" required autoComplete="current-password" className="field !border-taupe/40 text-smoke" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
    </form>
  );
}
