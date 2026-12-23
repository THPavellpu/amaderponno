// SAMPLE DATA ONLY: prices, stock and charges are made up. Replace them in the admin panel.
import mongoose from "mongoose";
import { db } from "../src/lib/db";
import { Category, DeliveryZone, Product } from "../src/models";

await db();
if ((await Category.countDocuments()) || (await DeliveryZone.countDocuments())) {
  console.log("The database already has data. Seed skipped.");
} else {
  const gur = await Category.create({ nameBn: "খেজুরের গুড়", nameEn: "Date Palm Jaggery", slug: "khejur-gur", seasonal: true, inSeason: true, sortOrder: 1 });
  await Category.create([
    { nameBn: "মধু", nameEn: "Honey", slug: "honey", sortOrder: 2 },
    { nameBn: "ঘি", nameEn: "Ghee", slug: "ghee", sortOrder: 3 },
  ]);
  const items = [
    ["পাটালি গুড়", "Patali Gur", "patali-gur", "PATALI"],
    ["ঝোলা গুড়", "Jhola Gur", "jhola-gur", "JHOLA"],
    ["বীজ/চকলেট গুড়", "Beej Chocolate Gur", "beej-gur", "BEEJ"],
    ["দানাদার গুড়", "Danadar Gur", "danadar-gur", "DANA"],
  ];
  for (const [nameBn, nameEn, slug, sku] of items) {
    await Product.create({
      nameBn, nameEn, slug, category: gur._id, status: "draft",
      variants: [
        { label: "৫০০ গ্রাম", sku: `${sku}-500`, price: 300, stock: 0 },
        { label: "১ কেজি", sku: `${sku}-1000`, price: 580, stock: 0 },
      ],
    });
  }
  await DeliveryZone.create([
    { name: "Inside Dhaka", districts: ["Dhaka"], charge: 70, eta: "1-2 working days" },
    { name: "Outside Dhaka", isDefault: true, charge: 130, eta: "2-4 working days" },
  ]);
  console.log("Sample categories, draft products and delivery zones added.");
}
await mongoose.disconnect();
