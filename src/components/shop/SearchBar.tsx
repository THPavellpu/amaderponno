import { Search } from "lucide-react";

export function SearchBar({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form action="/search" role="search" className="relative">
      <label htmlFor="q" className="sr-only">পণ্য খুঁজুন</label>
      <input id="q" name="q" defaultValue={defaultValue} placeholder="পণ্য খুঁজুন… (যেমন: গুড়, মধু, ঘি)" enterKeyHint="search" autoComplete="off" className="input rounded-full bg-white pl-4 pr-12" />
      <button className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-brand" aria-label="খুঁজুন"><Search size={20} aria-hidden /></button>
    </form>
  );
}
