import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { site } from "@/config/site";

const secret = () => new TextEncoder().encode(site.authSecret);

export async function proxy(req) {
  const { pathname } = req.nextUrl;
  const isLogin = pathname === "/admin/login" || pathname === "/api/admin/login";
  if (isLogin) return NextResponse.next();

  const token = req.cookies.get("fa_admin")?.value;
  let ok = false;
  if (token) {
    try { await jwtVerify(token, secret()); ok = true; } catch {}
  }
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/admin/login", req.url));
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
