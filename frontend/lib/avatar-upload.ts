import { createClient } from "@/lib/supabase/client";

export const AVATAR_BUCKET = "avatars";
export const AVATAR_OUTPUT_SIZE = 256;
export const AVATAR_MAX_TARGET_BYTES = 64 * 1024;
export const AVATAR_MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
}

export function getAvatarStoragePath(userId: string, mimeType: string): string {
  const ext = mimeType === "image/jpeg" ? "jpg" : "webp";
  return `${userId}/avatar.${ext}`;
}

/**
 * Encodes an HTMLCanvasElement as high-quality, small-size WebP (stepping
 * quality down only when above 64 KB), falling back to JPEG if WebP encoding
 * isn't supported by the browser.
 */
export async function canvasToOptimizedBlob(
  canvas: HTMLCanvasElement,
): Promise<{ blob: Blob; mimeType: string }> {
  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), type, quality),
    );

  const qualities = [0.84, 0.78, 0.72, 0.66, 0.6];

  for (const quality of qualities) {
    const webp = await toBlob("image/webp", quality);
    if (!webp || webp.type !== "image/webp") break;
    if (webp.size <= AVATAR_MAX_TARGET_BYTES || quality === 0.6) {
      return { blob: webp, mimeType: "image/webp" };
    }
  }

  for (const quality of qualities) {
    const jpeg = await toBlob("image/jpeg", quality);
    if (jpeg && (jpeg.size <= AVATAR_MAX_TARGET_BYTES || quality === 0.6)) {
      return { blob: jpeg, mimeType: "image/jpeg" };
    }
  }

  throw new Error("Could not compress this image. Please try another photo.");
}

export async function uploadUserAvatar(
  userId: string,
  blob: Blob,
): Promise<string> {
  const supabase = createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const mimeType = blob.type === "image/jpeg" ? "image/jpeg" : "image/webp";
  const path = getAvatarStoragePath(userId, mimeType);

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, blob, {
      contentType: mimeType,
      upsert: true,
      cacheControl: "31536000",
    });

  if (error) {
    if (/bucket.*not found/i.test(error.message)) {
      throw new Error(
        "The 'avatars' Storage bucket is not created in Supabase yet. Run the avatars migration SQL in Supabase Dashboard.",
      );
    }
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  const sep = data.publicUrl.includes("?") ? "&" : "?";
  return `${data.publicUrl}${sep}v=${Date.now()}`;
}

export async function removeUserAvatar(userId: string): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;

  await supabase.storage
    .from(AVATAR_BUCKET)
    .remove([`${userId}/avatar.webp`, `${userId}/avatar.jpg`])
    .catch(() => {});
}
