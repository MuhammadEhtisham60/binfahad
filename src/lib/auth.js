import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./db";

export const COOKIE = "fa_admin";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "insecure-dev-secret-change-me");

export async function signSession(admin) {
  return new SignJWT({ id: admin.id, email: admin.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifyToken(token) {
  try {
    return (await jwtVerify(token, secret())).payload;
  } catch {
    return null;
  }
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

export function checkLogin(email, password) {
  const a = db.prepare("SELECT * FROM admins WHERE email=?").get(String(email || "").toLowerCase().trim());
  // compare against a dummy hash if missing to keep timing similar
  const hash = a?.password_hash || "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv";
  const ok = bcrypt.compareSync(String(password || ""), hash);
  return ok && a ? a : null;
}

// Defence in depth: route handlers call this in addition to middleware.
export async function requireAdmin() {
  const s = await getSession();
  if (!s) throw new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "content-type": "application/json" } });
  return s;
}

export function adminRoute(handler) {
  return async (req, ctx) => {
    try {
      await requireAdmin();
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof Response) return e;
      return Response.json({ error: e.message || "Server error" }, { status: 400 });
    }
  };
}
