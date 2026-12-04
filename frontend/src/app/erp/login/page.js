"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { Eye, EyeOff } from "lucide-react";
import { useLoginMutation } from "@/store/api";
import { setCredentials } from "@/store/authSlice";

export default function ErpLoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [v, setV] = useState({ email: "admin@fafabrics.pk", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      const res = await login(v).unwrap();
      if (!res.user?.is_staff_member && !res.user?.is_superuser) {
        setErr("This account does not have ERP backoffice access.");
        return;
      }
      dispatch(setCredentials(res));
      router.replace("/erp");
    } catch (e2) {
      setErr(e2?.data?.error || "Login failed. Ensure the Django backend is running on port 8000.");
    }
  }

  return (
    <div className="min-h-screen bg-ink text-smoke grid place-items-center p-6">
      <div className="w-full max-w-sm">
        <p className="font-logo font-bold text-5xl text-center leading-none tracking-[0.04em]">FA Fabric&apos;s</p>
        <p className="text-[0.62rem] tracking-[0.45em] text-taupe uppercase text-center mt-1 mb-10">ERP Backoffice Login</p>
        <form onSubmit={submit} className="space-y-5">
          <div><label className="label !text-taupe">Staff Email</label><input type="email" required className="field !border-taupe/40 text-smoke" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
          <div>
            <label className="label !text-taupe">Password</label>
            <div className="relative">
              <input type={showPw ? "text" : "password"} required className="field !border-taupe/40 !pr-11 text-smoke" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
              <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe hover:text-smoke transition-colors p-1">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
          <button disabled={isLoading} className="btn btn-primary w-full">{isLoading ? "Signing in…" : "Sign In to ERP"}</button>
        </form>
      </div>
    </div>
  );
}
