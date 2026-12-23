"use client";

import { useEffect } from "react";
import { rememberOrder } from "./cart-store";

/** Keeps the order in this phone's "my orders" list. */
export function RememberOrder({ number, token, at }: { number: string; token: string; at: string }) {
  useEffect(() => { rememberOrder({ n: number, t: token, at }); }, [number, token, at]);
  return null;
}
