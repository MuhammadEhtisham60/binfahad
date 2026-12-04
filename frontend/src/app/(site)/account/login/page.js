"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { Eye, EyeOff } from "lucide-react";
import { useLoginMutation } from "@/store/api";
import { setCredentials } from "@/store/authSlice";

export default function CustomerLoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [v, setV] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      const res = await login(v).unwrap();
      dispatch(setCredentials(res));
      router.push(res.user?.is_staff_member ? "/admin" : "/account");
    } catch (e2) {
      setErr(e2?.data?.error || "Invalid email or password.");
    }
  }

  return (
    <section className="bg-smoke pt-36 pb-24 min-h-[80vh]">
      <div className="container-x max-w-md mx-auto">
        <p className="eyebrow mb-3 text-center">Customer Account</p>
        <h1 className="font-serif text-5xl text-center mb-10">Sign In</h1>
        <form onSubmit={submit} className="space-y-5 bg-white border border-taupe/40 p-8">
          <div><label className="label" htmlFor="l-email">Email</label><input id="l-email" type="email" required className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="l-pw">Password</label>
            <div className="relative">
              <input id="l-pw" type={showPw ? "text" : "password"} required className="field !pr-11" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
              <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-ink transition-colors p-1">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <button disabled={isLoading} className="btn btn-primary w-full">{isLoading ? "Signing in…" : "Sign In"}</button>
          <p className="text-center text-sm text-stone pt-2">
            New to BinFahad Fabric&apos;s? <Link href="/account/register" className="text-bordeaux underline">Create an Account</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
