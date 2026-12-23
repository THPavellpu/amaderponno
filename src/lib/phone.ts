const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Accepts 01712345678, +8801712345678, 8801712-345678, ০১৭১২৩৪৫৬৭৮ … and returns 01712345678 (or the cleaned text if it is not valid). */
export function normalizePhone(raw: string) {
  let s = [...raw].map((c) => (BN_DIGITS.includes(c) ? String(BN_DIGITS.indexOf(c)) : c)).join("");
  s = s.replace(/[^\d]/g, "");
  if (s.startsWith("880") && s.length === 13) s = "0" + s.slice(3);
  return s;
}

export const PHONE_RE = /^01[3-9]\d{8}$/;
