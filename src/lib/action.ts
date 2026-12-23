import { ZodError } from "zod";
import { dhakaEnd, dhakaStart } from "./format";
import { UserError } from "./errors";

export type FormState = { error?: string; ok?: boolean };

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
export const flag = (fd: FormData, key: string) => fd.get(key) === "on";
export const num = (fd: FormData, key: string) => {
  const v = str(fd, key);
  return v === "" ? undefined : Number(v);
};
/** A date typed in the form, read as Bangladesh time. */
export const day = (fd: FormData, key: string, endOfDay = false) => {
  const v = str(fd, key);
  return v ? (endOfDay ? dhakaEnd(v) : dhakaStart(v)) : undefined;
};

const FRIENDLY: Record<string, string> = { slug: "web address (slug)", "variants.sku": "SKU", code: "coupon code", email: "email" };

/** Wraps a server action so that expected problems come back as a message instead of a crash. */
export function guarded(fn: (fd: FormData) => Promise<unknown>) {
  return async (_previous: FormState, fd: FormData): Promise<FormState> => {
    try {
      await fn(fd);
      return { ok: true };
    } catch (error) {
      if (error instanceof UserError) return { error: error.message };
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        return { error: issue.message };
      }
      const e = error as { code?: number; keyPattern?: Record<string, unknown>; name?: string; message?: string };
      if (e?.code === 11000) {
        const key = Object.keys(e.keyPattern ?? {})[0];
        return { error: `Another record already uses this ${FRIENDLY[key] ?? key ?? "value"}.` };
      }
      if (e?.name === "ValidationError") return { error: e.message ?? "Some fields are not valid." };
      throw error; // redirects and real bugs
    }
  };
}
