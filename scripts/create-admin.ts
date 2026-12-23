import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { db } from "../src/lib/db";
import { AdminUser } from "../src/models";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) {
  console.error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env.local");
  process.exit(1);
}
await db();
if (await AdminUser.exists({ email: ADMIN_EMAIL.toLowerCase() })) {
  console.log("That admin already exists. Nothing changed.");
} else {
  await AdminUser.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: "owner" });
  console.log(`Owner account created for ${ADMIN_EMAIL}. You can now remove ADMIN_PASSWORD from .env.local.`);
}
await mongoose.disconnect();
