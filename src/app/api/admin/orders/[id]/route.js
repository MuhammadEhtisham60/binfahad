import { adminRoute } from "@/lib/auth";
import { updateOrderStatus } from "@/lib/repo";

export const PATCH = adminRoute(async (req, { params }) => {
  const { id } = await params;
  const { status } = await req.json();
  updateOrderStatus(Number(id), status);
  return Response.json({ ok: true });
});
