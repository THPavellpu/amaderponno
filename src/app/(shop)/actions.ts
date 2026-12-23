"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { refreshShop } from "@/lib/cache-tags";
import { UserError } from "@/lib/errors";
import { clientIp } from "@/lib/ip";
import { rateLimit } from "@/lib/rate-limit";
import { type CartQuote, priceCart } from "@/services/cart";
import { orderInput, placeOrder } from "@/services/orders";
import { orderByNumberAndPhone } from "@/services/tracking";

/** Prices the cart from the database. Read-only. */
export async function quoteCart(raw: unknown): Promise<CartQuote | null> {
  try {
    return await priceCart(raw);
  } catch (error) {
    if (error instanceof ZodError) return null;
    throw error;
  }
}

export type OrderResult = { ok: true; number: string; token: string } | { ok: false; error: string; field?: string };

export async function submitOrder(raw: unknown): Promise<OrderResult> {
  try {
    const tooMany = "অল্প সময়ে অনেকগুলো অর্ডার করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";
    await rateLimit(`order-ip:${await clientIp()}`, 15, 3600_000, "Too many orders", tooMany);
    const parsed = orderInput.safeParse(raw);
    if (parsed.success) await rateLimit(`order-phone:${parsed.data.customer.phone}`, 8, 3600_000, "Too many orders", tooMany);

    const order = await placeOrder(raw as Parameters<typeof placeOrder>[0]);
    refreshShop(); // stock changed
    return { ok: true, number: order.number, token: order.publicToken };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.bn ?? "দুঃখিত, অর্ডারটি সম্পন্ন করা যায়নি।" };
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      if (issue.path[0] === "customer") return { ok: false, error: issue.message, field: String(issue.path[1]) };
      return { ok: false, error: "কার্টের তথ্যে সমস্যা আছে। কার্ট দেখে আবার চেষ্টা করুন।" };
    }
    console.error("order failed", error);
    return { ok: false, error: "দুঃখিত, অর্ডার সম্পন্ন করা যায়নি। একটু পরে আবার চেষ্টা করুন।" };
  }
}

/** "Track my order": needs the order number and the phone number it was placed with. */
export async function lookupOrder(raw: { number: string; phone: string }): Promise<{ error: string }> {
  const number = String(raw?.number ?? "").slice(0, 30);
  const phone = String(raw?.phone ?? "").slice(0, 30);
  try {
    const msg = "অনেকবার চেষ্টা করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।";
    await rateLimit(`track-ip:${await clientIp()}`, 20, 15 * 60_000, "Too many attempts", msg);
    await rateLimit(`track-order:${number.toUpperCase()}`, 8, 15 * 60_000, "Too many attempts", msg);
  } catch (error) {
    if (error instanceof UserError) return { error: error.bn ?? error.message };
    throw error;
  }
  const order = await orderByNumberAndPhone(number, phone);
  if (!order) return { error: "এই অর্ডার নম্বর ও মোবাইল নাম্বারের কোনো অর্ডার পাওয়া যায়নি। নম্বরগুলো আবার দেখে নিন।" };
  redirect(`/order-tracking/${order.token}`);
}
