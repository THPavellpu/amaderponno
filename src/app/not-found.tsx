import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-bold">পেজটি পাওয়া যায়নি</h1>
      <Link href="/" className="btn-primary mt-6">হোম পেজে যান</Link>
    </main>
  );
}
