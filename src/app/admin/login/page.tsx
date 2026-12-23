import Image from "next/image";
import { redirect } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { currentAdmin } from "@/lib/auth";
import { login } from "../auth-actions";

export const metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <Image src="/brand/logo.png" alt="আমাদের পণ্য" width={200} height={135} className="mx-auto mb-4 h-auto w-40" priority />
        <h1 className="mb-4 text-center text-lg font-bold">Admin sign in</h1>
        <AdminForm action={login} submit="Sign in">
          <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="input" /></div>
          <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></div>
        </AdminForm>
      </div>
    </main>
  );
}
