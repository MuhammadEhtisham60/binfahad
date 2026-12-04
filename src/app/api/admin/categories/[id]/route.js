import { adminRoute } from "@/lib/auth";
import { saveCategory, deleteCategory, getProducts } from "@/lib/repo";

export const PUT = adminRoute(async (req, { params }) => {
  const { id } = await params;
  const d = await req.json();
  if (!d.name?.trim()) return Response.json({ error: "Name is required" }, { status: 400 });
  saveCategory(d, Number(id));
  return Response.json({ ok: true });
});

export const DELETE = adminRoute(async (_req, { params }) => {
  const { id } = await params;
  const { db } = await import("@/lib/db");
  const n = db.prepare("SELECT COUNT(*) n FROM products WHERE category_id=?").get(Number(id)).n;
  if (n > 0) return Response.json({ error: `Cannot delete: ${n} product(s) use this category. Move or delete them first.` }, { status: 400 });
  deleteCategory(Number(id));
  return Response.json({ ok: true });
});
