"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
/** False while the page is being rendered on the server, true in the browser. Lets a form start from what the browser has saved. */
export const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);
