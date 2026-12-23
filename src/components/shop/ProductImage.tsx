import Image from "next/image";

/** Fills its parent (give the parent `relative` and an aspect ratio). Shows the brand leaf until a photo is added. */
export function ProductImage({ src, alt, sizes, priority, className = "" }: { src?: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  if (!src) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center bg-mint ${className}`} role="img" aria-label={alt}>
        <Image src="/brand/leaf.png" alt="" width={72} height={39} className="opacity-60" />
      </div>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
}
