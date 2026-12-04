import { adminRoute } from "@/lib/auth";
import { saveProduct, validateProduct } from "@/lib/repo";

export const POST = adminRoute(async (req) => {
  const d = await req.json();
  const errors = validateProduct(d);
  if (Object.keys(errors).length) return Response.json({ error: "Validation failed", errors }, { status: 400 });
  try {
    return Response.json({ id: saveProduct(d) }, { status: 201 });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return Response.json({ error: "SKU already exists", errors: { sku: "SKU already exists" } }, { status: 400 });
    throw e;
  }
});
