import "server-only";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminUser, LoginAttempt } from "@/models";
import { rateLimit } from "./rate-limit";
import { db } from "./db";
import { UserError } from "./errors";
import { atLeast, type Role } from "./roles";

export const SESSION_COOKIE = "ap_admin";
const HOURS = 12;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
  return new TextEncoder().encode(s);
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

export async function signIn(email: string, password: string) {
  await db();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const tooMany = "Too many attempts. Try again in 15 minutes.";
  await rateLimit(`ip:${ip}`, 30, 15 * 60_000, tooMany);
  await rateLimit(`email:${email}`, 8, 15 * 60_000, tooMany);

  const user = await AdminUser.findOne({ email, active: true });
  // Compare even when the user is unknown, so timing does not reveal which emails exist.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5e1Dk0nBvPzKcLwA2H6yqNpd7Hc2Xyu");
  if (!user || !ok) throw new UserError("Wrong email or password.");
  await LoginAttempt.deleteOne({ _id: `email:${email}` });
  await startSession(String(user._id), user.sessionVersion);
}

export async function startSession(userId: string, version: number) {
  const token = await new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${HOURS}h`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HOURS * 3600,
  });
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] }));
  } catch {
    return null;
  }
  await db();
  const user = await AdminUser.findById(payload.sub);
  if (!user || !user.active || user.sessionVersion !== payload.v) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role as Role };
}

/** Call at the top of every admin page and every server action. */
export async function requireAdmin(needed: Role = "staff") {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  if (!atLeast(user.role, needed)) redirect("/admin?denied=1");
  return user;
}
