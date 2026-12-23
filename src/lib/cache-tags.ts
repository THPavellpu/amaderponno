import { updateTag } from "next/cache";

export const CATALOG_TAG = "catalog";

/** Call from a server action after anything the shop displays has changed (products, stock, prices, categories, delivery, settings). */
export const refreshShop = () => updateTag(CATALOG_TAG);
