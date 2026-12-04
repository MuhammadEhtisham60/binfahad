import { addSubscriber } from "@/lib/repo";
import { validEmail } from "@/lib/validation";

export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  if (!validEmail(email)) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  const added = addSubscriber(email);
  return Response.json({ message: added ? "Thank you for subscribing to BinFahad Fabric's." : "You are already subscribed. Thank you!" });
}
