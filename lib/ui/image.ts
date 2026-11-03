"use client";
/** Downscale a photo so its longer side is at most `max` px and return a JPEG data URL. */
export async function downscaleToJpeg(file: File, max = 1024, quality = 0.85): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions).catch(
    () => createImageBitmap(file),
  );
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * k);
  const h = Math.round(bitmap.height * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; // flatten transparency (PNG screenshots)
  g.fillRect(0, 0, w, h);
  g.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return c.toDataURL("image/jpeg", quality);
}
