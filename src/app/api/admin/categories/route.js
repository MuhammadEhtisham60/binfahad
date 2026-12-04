import { adminRoute } from "@/lib/auth";
import { saveCategory } from "@/lib/repo";

export const POST = adminRoute(async (req) => {
  const d = await req.json();
  if (!d.name?.trim()) return Response.json({ error: "Name is required" }, { status: 400 });
  return Response.json({ id: saveCategory(d) }, { status: 201 });
});
