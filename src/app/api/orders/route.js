import { createOrder } from "@/lib/repo";
import { validateCheckout } from "@/lib/validation";

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) return Response.json({ error: "Invalid request." }, { status: 400 });
  const errors = validateCheckout(body.customer || {});
  if (Object.keys(errors).length) return Response.json({ error: "Please correct the highlighted fields.", errors }, { status: 400 });
  if (body.items.length > 30) return Response.json({ error: "Too many items in order." }, { status: 400 });
  try {
    const o = createOrder({ customer: body.customer, items: body.items, notes: (body.notes || "").slice(0, 500) });
    return Response.json({ order: o }, { status: 201 });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 409 });
  }
}
