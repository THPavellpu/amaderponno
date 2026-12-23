"use client";

import { useState } from "react";

const MAX_SIDE = 1600;

/** Shrinks a photo in the browser so uploads stay small and fast (a phone photo can be 5 MB+). */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file; // the server still enforces its own size limit
  }
}

export function ImageInput({ name, multiple }: { name: string; multiple?: boolean }) {
  const [note, setNote] = useState("");
  return (
    <div>
      <input
        name={name}
        type="file"
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp"
        className="input"
        onChange={async (event) => {
          const input = event.currentTarget;
          const files = Array.from(input.files ?? []);
          if (!files.length) return setNote("");
          setNote("Preparing photos…");
          const list = new DataTransfer();
          for (const file of files) list.items.add(await shrink(file));
          input.files = list.files;
          const kb = Math.round(Array.from(list.files).reduce((sum, f) => sum + f.size, 0) / 1024);
          setNote(`${files.length} photo${files.length > 1 ? "s" : ""} ready (${kb} KB)`);
        }}
      />
      {note && <p className="mt-1 text-xs text-brand">{note}</p>}
    </div>
  );
}
