"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { Eye, EyeOff } from "lucide-react";
import { useRegisterMutation } from "@/store/api";
import { setCredentials } from "@/store/authSlice";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [register, { isLoading }] = useRegisterMutation();
  const [v, setV] = useState({ full_name: "", email: "", phone: "", whatsapp: "", password: "", address: "", city: "" });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      const res = await register(v).unwrap();
      dispatch(setCredentials(res));
      router.push("/account");
    } catch (e2) {
      setErr(e2?.data?.error || "Registration failed.");
    }
  }

  return (
    <section className="bg-smoke pt-36 pb-24 min-h-[80vh]">
      <div className="container-x max-w-lg mx-auto">
        <p className="eyebrow mb-3 text-center">Join BinFahad Fabric&apos;s</p>
        <h1 className="font-serif text-5xl text-center mb-10">Create Account</h1>
        <form onSubmit={submit} className="space-y-4 bg-white border border-taupe/40 p-8">
          <div><label className="label">Full Name *</label><input required className="field" value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Email *</label><input type="email" required className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
            <div>
              <label className="label">Password (6+ chars) *</label>
              <div className="relative">
                <input type={showPw ? "text" : "password"} required minLength={6} className="field !pr-11" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-ink transition-colors p-1">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Phone Number *</label><input required placeholder="03XXXXXXXXX" className="field" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div>
            <div><label className="label">WhatsApp Number</label><input placeholder="03XXXXXXXXX" className="field" value={v.whatsapp} onChange={(e) => setV({ ...v, whatsapp: e.target.value })} /></div>
          </div>
          <div><label className="label">Address</label><input className="field" value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} /></div>
          <div><label className="label">City</label><input className="field" value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} /></div>
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <button disabled={isLoading} className="btn btn-primary w-full">{isLoading ? "Creating…" : "Create Account"}</button>
          <p className="text-center text-sm text-stone pt-2">
            Already have an account? <Link href="/account/login" className="text-bordeaux underline">Sign In</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
