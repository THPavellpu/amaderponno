import mongoose, { type InferSchemaType, type Model, type Schema as SchemaType } from "mongoose";
import { ORDER_STATUSES } from "@/lib/order-status";
import { ROLES } from "@/lib/roles";

const { Schema, model, models } = mongoose;

const taka = { type: Number, min: 0, validate: Number.isInteger };
const text = { type: String, trim: true, default: "" };

const seo = { title: text, description: text, noindex: { type: Boolean, default: false } };

const category = new Schema(
  {
    nameBn: { type: String, required: true, trim: true },
    nameEn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    previousSlugs: [String], // for 301 redirects on the storefront
    image: text,
    introBn: text,
    introEn: text,
    sortOrder: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    seasonal: { type: Boolean, default: false },
    inSeason: { type: Boolean, default: true },
    seo,
  },
  { timestamps: true },
);

const variant = new Schema({
  label: { type: String, required: true, trim: true }, // e.g. "500 g"
  sku: { type: String, required: true, trim: true, uppercase: true },
  price: { ...taka, required: true },
  stock: { ...taka, default: 0 },
  lowStockAt: { ...taka, default: 5 },
  active: { type: Boolean, default: true },
});

const product = new Schema(
  {
    nameBn: { type: String, required: true, trim: true },
    nameEn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    previousSlugs: [String],
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    images: [{ url: String, alt: String }],
    videoUrl: text,
    descriptionBn: text,
    descriptionEn: text,
    ingredients: text,
    origin: text,
    production: text,
    storage: text,
    shelfLife: text,
    variants: [variant],
    discount: {
      type: { type: String, enum: ["none", "percent", "fixed"], default: "none" },
      value: { type: Number, default: 0, min: 0 },
      startsAt: Date,
      endsAt: Date,
    },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    featured: { type: Boolean, default: false },
    seasonal: { type: Boolean, default: false },
    inSeason: { type: Boolean, default: true },
    seo,
  },
  { timestamps: true },
);
product.index({ "variants.sku": 1 }, { unique: true });
product.index({ status: 1, category: 1 });

const coupon = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { ...taka, required: true },
    minOrder: { ...taka, default: 0 },
    maxDiscount: taka,
    usageLimit: taka,
    usedCount: { type: Number, default: 0 },
    startsAt: Date,
    endsAt: Date,
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const deliveryZone = new Schema({
  name: { type: String, required: true, trim: true },
  districts: [String],
  isDefault: { type: Boolean, default: false }, // used for districts in no other zone
  charge: { ...taka, required: true },
  freeAbove: taka,
  eta: text,
  active: { type: Boolean, default: true },
});

const order = new Schema(
  {
    number: { type: String, required: true, unique: true },
    publicToken: { type: String, required: true, unique: true }, // unguessable tracking link
    requestId: { type: String, unique: true, sparse: true }, // stops a double-tapped submit creating two orders
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true, index: true },
      division: String,
      district: { type: String, required: true },
      upazila: String, // thana or upazila, English name
      area: String,
      address: { type: String, required: true },
      note: String,
    },
    // Snapshots: later product edits must not change past orders.
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: "Product" },
        variantId: Schema.Types.ObjectId,
        name: String,
        variant: String,
        sku: String,
        listPrice: Number,
        unitPrice: Number,
        quantity: Number,
      },
    ],
    subtotal: taka,
    couponCode: String,
    couponDiscount: { ...taka, default: 0 },
    deliveryZone: String,
    deliveryCharge: taka,
    total: taka,
    paymentMethod: { type: String, enum: ["cod"], default: "cod" },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    history: [{ _id: false, status: String, at: Date, by: String, note: String }],
  },
  { timestamps: true },
);
order.index({ createdAt: -1 });

const inventoryMovement = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, required: true },
    label: String,
    change: { type: Number, required: true },
    after: { type: Number, required: true },
    reason: { type: String, required: true },
    by: String,
  },
  { timestamps: true },
);
inventoryMovement.index({ createdAt: -1 });

const siteSettings = new Schema({
  key: { type: String, unique: true, default: "site" },
  businessName: { type: String, default: "আমাদের পণ্য" },
  phone: text,
  whatsapp: text,
  email: text,
  address: text,
  facebook: text,
  youtube: text,
});

const adminUser = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: "staff" },
    active: { type: Boolean, default: true },
    sessionVersion: { type: Number, default: 0 }, // bump to sign the user out everywhere
  },
  { timestamps: true },
);

const auditLog = new Schema({ by: String, action: String, target: String }, { timestamps: true });
auditLog.index({ createdAt: -1 });

const counter = new Schema({ _id: String, seq: { type: Number, default: 0 } });
const loginAttempt = new Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 },
});

function define<S extends SchemaType>(name: string, schema: S) {
  return (models[name] as Model<InferSchemaType<S>>) || model(name, schema);
}

export const Category = define("Category", category);
export const Product = define("Product", product);
export const Coupon = define("Coupon", coupon);
export const DeliveryZone = define("DeliveryZone", deliveryZone);
export const Order = define("Order", order);
export const InventoryMovement = define("InventoryMovement", inventoryMovement);
export const SiteSettings = define("SiteSettings", siteSettings);
export const AdminUser = define("AdminUser", adminUser);
export const AuditLog = define("AuditLog", auditLog);
export const Counter = define("Counter", counter);
export const LoginAttempt = define("LoginAttempt", loginAttempt);

export type Id = mongoose.Types.ObjectId;
