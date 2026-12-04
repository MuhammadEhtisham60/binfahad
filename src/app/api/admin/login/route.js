import { COOKIE, checkLogin, signSession } from "@/lib/auth";

// Simple in-memory brute-force throttle (per IP). Use a shared store if you run multiple instances.
const attempts = new Map();

export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rec = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - rec.t > 15 * 60_000) { rec.n = 0; rec.t = Date.now(); }
  if (rec.n >= 8) return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  const { email, password } = await req.json().catch(() => ({}));
  const admin = checkLogin(email, password);
  if (!admin) {
    attempts.set(ip, { ...rec, n: rec.n + 1 });
    return Response.json({ error: "Invalid email or password." }, { status: 401 });
  }
  attempts.delete(ip);
  const token = await signSession(admin);
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  return res;
}
