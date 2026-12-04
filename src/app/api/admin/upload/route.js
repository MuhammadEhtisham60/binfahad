import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { adminRoute } from "@/lib/auth";

const MAX = 6 * 1024 * 1024;
// Verify real image type by magic bytes, not just client-supplied MIME.
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return ".jpg";
  if (buf.slice(0, 8).toString("hex") === "89504e470d0a1a0a") return ".png";
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return ".webp";
  return null;
}

export const POST = adminRoute(async (req) => {
  const form = await req.formData();
  const files = form.getAll("files").filter((f) => typeof f === "object");
  if (!files.length) return Response.json({ error: "No files provided" }, { status: 400 });
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  const urls = [];
  for (const f of files) {
    if (f.size > MAX) return Response.json({ error: `${f.name} exceeds 6MB` }, { status: 400 });
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = sniff(buf);
    if (!ext) return Response.json({ error: `${f.name} is not a valid JPG, PNG or WebP image` }, { status: 400 });
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    await fs.writeFile(path.join(dir, name), buf);
    urls.push(`/api/files/${name}`);
  }
  return Response.json({ urls });
});
