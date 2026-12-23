# আমাদের পণ্য — shop and admin panel

Stage 1: database, business rules and the admin panel. Stage 2: the customer storefront, connected to the same data.

## Run it on your computer

1. Install Node.js 20.19 or newer.
2. Create a free MongoDB Atlas cluster (https://www.mongodb.com/atlas) and copy its connection string. Atlas is needed (or any MongoDB *replica set*) because orders use transactions.
3. In this folder:
   ```
   npm install
   cp .env.example .env.local      # then fill in MONGODB_URI, AUTH_SECRET, ADMIN_* values
   npm run create-admin            # makes the first owner account
   npm run seed                    # optional: sample categories, draft products, delivery zones
   npm run dev                     # open http://localhost:3000/admin
   ```
   Make AUTH_SECRET with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   After `create-admin`, delete ADMIN_PASSWORD from `.env.local`.

The seed data is sample data only. Prices, stock and delivery charges in it are made up; the products are drafts.

## What the admin panel does

| Page | Who | What |
|---|---|---|
| Dashboard | everyone | orders today, waiting orders, 30-day sales, low stock, latest orders |
| Orders | staff+ | search, filter, move through Pending → Confirmed → Processing → Shipped → Delivered; cancel (stock returns); refund (manager+) |
| Stock | staff+ | add or remove stock with a reason; low-stock flags; full change history |
| Products | manager+ | names (Bengali/English), several weights with their own price/SKU/stock, photos, discount with dates, SEO fields, draft or published |
| Categories | manager+ | add, hide, reorder, mark seasonal and switch "in season" on or off |
| Discounts & coupons | manager+ | coupon codes (percent or fixed, minimum order, cap, usage limit, dates). Per-product discounts are on the product page |
| Delivery | manager+ | zones by district with charge, free-delivery threshold and delivery time; one default zone for all other districts |
| Site settings | manager+ | phone, address, social links |
| Team | owner | accounts, roles, password resets, activity log |

## The storefront (Bengali, phone first)

| Page | Address | Notes |
|---|---|---|
| Home | `/` | category icons, "today's special" cards (products marked *featured* in admin), more products, footer with address and delivery charges |
| All categories | `/categories` | |
| Category | `/category/<slug>` | sort by newest / price, numbered page links, season notice, sold-out items listed last |
| Product | `/product/<slug>` | photo gallery, weight options with live price, quantity, buy bar fixed to the bottom on phones, "Buy now" |
| Search | `/search?q=` | Bengali, English and Banglish (`modhu`, `gur`, `ghee`, `khejur`…) |
| Cart | `/cart` | quantity, remove, coupon, totals. Saved on the phone; holds only product ids and counts |
| Checkout | `/checkout` | বিভাগ → জেলা → থানা/উপজেলা lists (all 64 districts, 495 upazilas, 108 city thanas), phone number cleaning (`+880…`, Bengali digits), saved address for next time |
| Order confirmation | `/order-success/<secret>` | |
| Tracking | `/order-tracking/<secret>`, `/track` | private link, or order number + phone number |

What the admin controls shows up on the shop at once: prices, discounts, stock, categories, season on/off, delivery charges, address and phone in the footer, and hiding or renaming a category (the old address redirects permanently).

Everything a customer sees is priced on the server. The browser only sends "this product, this weight, this many". Double-tapping *Confirm order* creates one order. Repeated order and tracking attempts are rate-limited.

SEO built in: page titles and descriptions (editable per product and category), canonical links, structured data (Product, Offer, Breadcrumb, Organization, WebSite), `sitemap.xml`, `robots.txt`, permanent redirects when an address changes, and `noindex` for cart, checkout, tracking, search and sorted lists.

## How it protects the shop

- Prices, discounts, delivery and stock are always worked out on the server. A customer cannot change them.
- Stock can never go below zero, even when many orders arrive at the same moment.
- Orders keep a copy of the product name, weight and price, so editing a product later never changes old orders.
- Every admin page and every admin action checks the signed-in user's role. Passwords are hashed, sessions expire after 12 hours, repeated wrong logins are blocked for 15 minutes, and changing a password signs out other devices.
- Uploaded images are checked by their content (JPG, PNG, WebP only) and shrunk in the browser first.

## Checks

`npm run typecheck`, `npm run lint`, `npm run build` all pass.
`npm test` runs 18 business-rule checks against a throwaway database (`amader-ponno-test`, dropped afterwards). It needs the same MongoDB as above.

## Going live

- Hosting: Vercel's free plan does not allow commercial sites; use a paid plan or your own server. Put the database in a region near Bangladesh (Singapore).
- Vercel: use `amader-ponno` as the Root Directory if importing the parent folder. Import your private `.env.vercel` file under Project Settings > Environment Variables, confirm `SITE_URL` matches your deployed address, fill in the Cloudinary values, then deploy or redeploy. Keep this file private; the one-time `ADMIN_*` credentials are not needed on Vercel.
- Set `SITE_URL` to your real address (https://www.amaderponno.com) so links and the sitemap are right. Add the three `CLOUDINARY_*` values. Without them, photos are kept in a local `.data` folder, which is only for trying things out.
- Set `AUTH_SECRET` and `MONGODB_URI` as environment variables on the host.
- Before launch: turn on Atlas backups, and keep the Atlas network allow-list as tight as the host allows.

## Not built yet

Online payment (bKash, Nagad, cards), SMS or email notifications, customer accounts and wishlist, reviews, blog, banners and the hero banner, English pages (`/en`), Google Analytics and Search Console set-up, privacy / returns / terms pages, and a product video player. Orders are cash on delivery for now.

## Where things are

`src/app/(shop)` the storefront · `src/components/shop` its pieces · `src/models` database shapes · `src/services` business rules (orders, stock, uploads) · `src/lib` shared helpers · `src/app/admin` the panel · `src/data/bd-districts.ts` divisions and districts · `scripts` setup and tests
