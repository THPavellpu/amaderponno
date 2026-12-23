import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-5xl font-bold text-brand/30" aria-hidden>৪০৪</p>
      <h1 className="mt-3 text-xl font-bold">পেজটি পাওয়া যায়নি</h1>
      <p className="mt-1 text-muted">লিংকটি ভুল হতে পারে অথবা পণ্যটি আর নেই।</p>
      <Link href="/" className="btn-primary mt-6">হোম পেজে যান</Link>
    </div>
  );
}
