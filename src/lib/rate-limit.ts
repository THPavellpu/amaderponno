import { LoginAttempt } from "@/models";
import { db } from "./db";
import { UserError } from "./errors";

/** Counts one use of `key` in a fixed window and refuses once `limit` is passed. Stored in MongoDB, so it works across servers. */
export async function rateLimit(key: string, limit: number, windowMs: number, message = "Too many attempts. Try again later.", bn?: string) {
  await db();
  const now = new Date();
  await LoginAttempt.deleteOne({ _id: key, expiresAt: { $lte: now } });
  const row = await LoginAttempt.findOneAndUpdate(
    { _id: key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowMs) } },
    { upsert: true, returnDocument: "after" },
  );
  if (row!.count > limit) throw new UserError(message, bn);
}
