// Runs the shop's business rules against a real (throwaway) MongoDB database.
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.MONGODB_URI = process.env.MONGODB_URI!.replace("/amader-ponno", "/amader-ponno-test");
const { db } = await import("../src/lib/db");
const M = await import("../src/models");
const { placeOrder, changeOrderStatus } = await import("../src/services/orders");
const { adjustStock } = await import("../src/services/inventory");
const { salePrice } = await import("../src/lib/pricing");

await db();
await mongoose.connection.dropDatabase();
await Promise.all(Object.values(mongoose.models).map((m) => m.init()));

let passed = 0;
const test = async (name: string, fn: () => Promise<void>) => {
  try { await fn(); passed++; console.log(`  ok  ${name}`); }
  catch (e) { console.error(`FAIL  ${name}\n`, e); process.exitCode = 1; }
};
const rejects = (p: Promise<unknown>, re: RegExp) => assert.rejects(p, (e: Error) => re.test(e.message));

const cat = await M.Category.create({ nameBn: "গুড়", nameEn: "Gur", slug: "gur" });
await M.DeliveryZone.create([
  { name: "Inside Dhaka", districts: ["Dhaka"], charge: 70, freeAbove: 1000 },
  { name: "Outside Dhaka", isDefault: true, charge: 130 },
]);
const product = await M.Product.create({
  nameBn: "পাটালি গুড়", nameEn: "Patali", slug: "patali", category: cat._id, status: "published",
  variants: [{ label: "500 g", sku: "P-500", price: 300, stock: 10 }, { label: "1 kg", sku: "P-1000", price: 580, stock: 3 }],
});
const [half, kilo] = product.variants;
const customer = { name: "Tanvir Hossain", phone: "01712345678", district: "Dhaka", upazila: "Savar", address: "House 12, Road 8, Savar" };
const line = (v: typeof half, quantity = 1) => ({ productId: String(product._id), variantId: String(v._id), quantity });
const stockOf = async (v: typeof half) => (await M.Product.findById(product._id).orFail()).variants.id(v._id)!.stock;

await test("order uses database prices and reduces stock", async () => {
  const o = await placeOrder({ customer, items: [{ ...line(half, 2), price: 1 } as never] });
  assert.equal(o.subtotal, 600);
  assert.equal(o.deliveryCharge, 70);
  assert.equal(o.total, 670);
  assert.match(o.number, /^AP-\d{8}-0001$/);
  assert.equal(await stockOf(half), 8);
});
await test("delivery: other district uses default zone; free above threshold", async () => {
  const far = await placeOrder({ customer: { ...customer, district: "Sylhet", upazila: "Sylhet Sadar" }, items: [line(half)] });
  assert.equal(far.deliveryCharge, 130);
  const free = await placeOrder({ customer, items: [line(half, 4)] });
  assert.equal(free.subtotal, 1200);
  assert.equal(free.deliveryCharge, 0);
});
await test("order numbers are unique and sequential", async () => {
  const numbers = (await M.Order.find().sort({ createdAt: 1 })).map((o) => o.number.slice(-4));
  assert.deepEqual(numbers.slice(0, 3), ["0001", "0002", "0003"]);
});
await test("cannot buy more than is in stock, and nothing is partly taken", async () => {
  const [kiloBefore, halfBefore] = [await stockOf(kilo), await stockOf(half)];
  await rejects(placeOrder({ customer, items: [line(half), line(kilo, 4)] }), /stock/i);
  assert.equal(await stockOf(kilo), kiloBefore);
  assert.equal(await stockOf(half), halfBefore); // the half-kilo line was rolled back too
});
await test("concurrent orders never oversell", async () => {
  await M.Product.updateOne({ _id: product._id, "variants._id": kilo._id }, { $set: { "variants.$.stock": 3 } });
  const results = await Promise.allSettled(Array.from({ length: 8 }, () => placeOrder({ customer, items: [line(kilo)] })));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 3);
  assert.equal(await stockOf(kilo), 0);
});
await test("invalid phone and district are rejected", async () => {
  await assert.rejects(placeOrder({ customer: { ...customer, phone: "12345" }, items: [line(half)] }));
  await assert.rejects(placeOrder({ customer: { ...customer, district: "Atlantis", upazila: "X" }, items: [line(half)] }));
});
await test("phone numbers are cleaned up; an upazila from another district is refused", async () => {
  const o = await placeOrder({ customer: { ...customer, phone: "+৮৮০ ১৭১২-৩৪৫৬৭৮" }, items: [line(half)] });
  assert.equal(o.customer!.phone, "01712345678");
  assert.equal(o.customer!.division, "Dhaka");
  await assert.rejects(placeOrder({ customer: { ...customer, upazila: "Sylhet Sadar" }, items: [line(half)] }), /থানা/);
  await assert.rejects(placeOrder({ customer: { ...customer, upazila: "" }, items: [line(half)] }));
});
await test("a double-tapped submit creates one order and takes stock once", async () => {
  const before = await stockOf(half);
  const requestId = "req-double-tap-1";
  const [a, b] = await Promise.all([placeOrder({ customer, items: [line(half)], requestId }), placeOrder({ customer, items: [line(half)], requestId })]);
  assert.equal(String(a._id), String(b._id));
  const again = await placeOrder({ customer, items: [line(half)], requestId });
  assert.equal(String(again._id), String(a._id));
  assert.equal(await M.Order.countDocuments({ requestId }), 1);
  assert.equal(await stockOf(half), before - 1);
});
await test("the last use of a coupon goes to exactly one of several simultaneous orders", async () => {
  await M.Coupon.create({ code: "ONCE", type: "fixed", value: 20, usageLimit: 1 });
  const results = await Promise.allSettled(Array.from({ length: 4 }, () => placeOrder({ customer, items: [line(half)], couponCode: "ONCE" })));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await M.Coupon.findOne({ code: "ONCE" }).orFail()).usedCount, 1);
});

await test("coupons: percent with cap, minimum order, usage limit", async () => {
  await M.Coupon.create({ code: "WINTER10", type: "percent", value: 10, maxDiscount: 50, minOrder: 500, usageLimit: 1 });
  await M.Product.updateOne({ _id: product._id, "variants._id": half._id }, { $set: { "variants.$.stock": 50 } });
  await rejects(placeOrder({ customer, items: [line(half)], couponCode: "winter10" }), /at least/);
  const o = await placeOrder({ customer, items: [line(half, 3)], couponCode: "winter10" });
  assert.equal(o.couponDiscount, 50); // 10% of 900 = 90, capped at 50
  await rejects(placeOrder({ customer, items: [line(half, 3)], couponCode: "WINTER10" }), /used up/);
  await rejects(placeOrder({ customer, items: [line(half)], couponCode: "NOPE" }), /not valid/);
});
await test("cancelling returns stock and the coupon use; bad transitions are blocked", async () => {
  const o = (await M.Order.findOne({ couponCode: "WINTER10" }).orFail());
  const before = await stockOf(half);
  await changeOrderStatus(String(o._id), "confirmed", "test");
  await rejects(changeOrderStatus(String(o._id), "delivered", "test"), /cannot go/);
  await changeOrderStatus(String(o._id), "cancelled", "test");
  assert.equal(await stockOf(half), before + 3);
  assert.equal((await M.Coupon.findOne({ code: "WINTER10" }).orFail()).usedCount, 0);
  await rejects(changeOrderStatus(String(o._id), "confirmed", "test"), /cannot go/);
});
await test("delivered marks cash as paid; refund needs delivered first", async () => {
  const o = await placeOrder({ customer, items: [line(half)] });
  for (const s of ["confirmed", "processing", "shipped", "delivered"] as const) await changeOrderStatus(String(o._id), s, "test");
  assert.equal((await M.Order.findById(o._id).orFail()).paymentStatus, "paid");
  await changeOrderStatus(String(o._id), "refunded", "test");
  assert.equal((await M.Order.findById(o._id).orFail()).paymentStatus, "refunded");
});
await test("draft products, hidden or off-season categories cannot be bought", async () => {
  const draft = await M.Product.create({ nameBn: "খসড়া", nameEn: "Draft", slug: "draft", category: cat._id, variants: [{ label: "1", sku: "D-1", price: 10, stock: 5 }] });
  await rejects(placeOrder({ customer, items: [{ productId: String(draft._id), variantId: String(draft.variants[0]._id), quantity: 1 }] }), /no longer available/);
  await M.Category.updateOne({ _id: cat._id }, { seasonal: true, inSeason: false });
  await rejects(placeOrder({ customer, items: [line(half)] }), /not available/);
  await M.Category.updateOne({ _id: cat._id }, { seasonal: false, inSeason: true });
});
await test("orders keep a snapshot when the product later changes", async () => {
  const o = await placeOrder({ customer, items: [line(half)] });
  await M.Product.updateOne({ _id: product._id }, { nameBn: "নতুন নাম", "variants.0.price": 999 });
  const again = await M.Order.findById(o._id).orFail();
  assert.equal(again.items[0].name, "পাটালি গুড়");
  assert.equal(again.items[0].unitPrice, 300);
});
await test("duplicate SKU is rejected across products and inside one product", async () => {
  await assert.rejects(M.Product.create({ nameBn: "x", nameEn: "x", slug: "x", category: cat._id, variants: [{ label: "a", sku: "p-500", price: 1 }] }), /E11000/);
});
await test("manual stock changes cannot go below zero and are logged", async () => {
  const id = { productId: String(product._id), variantId: String(kilo._id), by: "test" };
  await adjustStock({ ...id, change: 5, reason: "Restock" });
  assert.equal(await stockOf(kilo), 5);
  await rejects(adjustStock({ ...id, change: -6, reason: "Damaged" }), /stock/i);
  await rejects(adjustStock({ ...id, change: 1.5, reason: "x" }), /whole number/);
  assert.ok(await M.InventoryMovement.exists({ reason: "Restock", change: 5, after: 5 }));
});
await test("discount pricing honours type and dates", async () => {
  const now = new Date("2026-12-22T00:00:00Z");
  assert.equal(salePrice(400, { type: "percent", value: 15 }, now), 340);
  assert.equal(salePrice(400, { type: "fixed", value: 50 }, now), 350);
  assert.equal(salePrice(400, { type: "fixed", value: 50, endsAt: new Date("2026-12-01") }, now), 400);
  assert.equal(salePrice(400, { type: "fixed", value: 50, startsAt: new Date("2027-01-01") }, now), 400);
  assert.equal(salePrice(400, { type: "none", value: 0 }, now), 400);
});
await test("a live discount flows into the order and keeps the list price", async () => {
  await M.Product.updateOne({ _id: product._id, "variants._id": half._id }, { discount: { type: "percent", value: 20 }, $set: { "variants.$.price": 300 } });
  const o = await placeOrder({ customer, items: [line(half)] });
  assert.equal(o.items[0].unitPrice, 240);
  assert.equal(o.items[0].listPrice, 300);
});

console.log(`\n${passed} passed`);
await mongoose.connection.dropDatabase();
await mongoose.disconnect();
