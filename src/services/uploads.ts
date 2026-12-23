import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { UserError } from "@/lib/errors";

const MAX_BYTES = 3 * 1024 * 1024;

// Decide the type from the file's own bytes, not from its name or declared type.
function imageType(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function saveImage(file: File) {
  if (file.size > MAX_BYTES) throw new UserError("Each image must be under 3 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = imageType(bytes);
  if (!ext) throw new UserError("Only JPG, PNG or WebP images are allowed.");

  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
  if (cloud_name && api_key && api_secret) {
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    const result = await cloudinary.uploader.upload(`data:image/${ext};base64,${bytes.toString("base64")}`, { folder: "amader-ponno" });
    return result.secure_url;
  }
  if (process.env.VERCEL) throw new UserError("Image storage is not set up. Add the Cloudinary keys.");
  const name = `${randomUUID()}.${ext}`;
  await mkdir(path.join(process.cwd(), ".data/uploads"), { recursive: true });
  await writeFile(path.join(process.cwd(), ".data/uploads", name), bytes);
  return `/uploads/${name}`;
}
