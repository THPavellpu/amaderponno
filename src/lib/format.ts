const TZ = "Asia/Dhaka";

export const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;

export const dateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(new Date(d));

/** yyyy-mm-dd in Bangladesh time, for <input type="date">. */
export const dateInput = (d?: Date | null) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d) : "");

export const dhakaStart = (day: string) => new Date(`${day}T00:00:00+06:00`);
export const dhakaEnd = (day: string) => new Date(`${day}T23:59:59.999+06:00`);

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
