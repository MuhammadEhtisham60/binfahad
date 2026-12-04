import { adminRoute } from "@/lib/auth";
import { saveProduct, deleteProduct, validateProduct } from "@/lib/repo";

export const PUT = adminRoute(async (req, { params }) => {
  const { id } = await params;
  const d = await req.json();
  const errors = validateProduct(d);
  if (Object.keys(errors).length) return Response.json({ error: "Validation failed", errors }, { status: 400 });
  try {
    saveProduct(d, Number(id));
    return Response.json({ ok: true });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return Response.json({ error: "SKU already exists", errors: { sku: "SKU already exists" } }, { status: 400 });
    throw e;
  }
});

export const DELETE = adminRoute(async (_req, { params }) => {
  const { id } = await params;
  deleteProduct(Number(id));
  return Response.json({ ok: true });
});
