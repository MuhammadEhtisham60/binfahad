"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function LoginForm() {
  const router = useRouter();
  const [v, setV] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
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
      <div>
        <label className="label !text-taupe" htmlFor="password">Password</label>
        <div className="relative">
          <input id="password" type={showPw ? "text" : "password"} required autoComplete="current-password" className="field !border-taupe/40 !pr-11 text-smoke" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
          <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe hover:text-smoke transition-colors p-1">
            {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
    </form>
  );
}
