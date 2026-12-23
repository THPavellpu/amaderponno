import mongoose, { type ClientSession } from "mongoose";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { InventoryMovement, Product } from "@/models";

/** Change stock by `change` units. Never lets stock go below zero, even under concurrent requests. */
export async function moveStock(
  session: ClientSession,
  input: { productId: string; variantId: string; change: number; reason: string; by: string },
) {
  const { productId, variantId, change } = input;
  const updated = await Product.findOneAndUpdate(
    { _id: productId, variants: { $elemMatch: { _id: variantId, stock: { $gte: -change } } } },
    { $inc: { "variants.$.stock": change } },
    { returnDocument: "after", session },
  );
  const found = updated?.variants.find((v) => String(v._id) === variantId);
  if (!updated || !found) {
    const name = (await Product.findById(productId).select("nameBn").session(session))?.nameBn ?? "পণ্যটির";
    throw new UserError("Not enough stock for this item.", `‘${name}’ এর পর্যাপ্ত স্টক নেই। কার্ট আপডেট করুন।`);
  }
  await InventoryMovement.create(
    [{ product: productId, variantId, label: `${updated.nameEn} (${found.label})`, change, after: found.stock, reason: input.reason, by: input.by }],
    { session },
  );
}

export async function adjustStock(input: Parameters<typeof moveStock>[1]) {
  if (!Number.isInteger(input.change) || input.change === 0) throw new UserError("Enter a whole number other than 0.");
  await db();
  await mongoose.connection.transaction((session) => moveStock(session, input));
}
