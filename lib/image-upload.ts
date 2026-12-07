export const IMAGE_BUCKET = "marketplace-images"
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp"

export async function validateImage(file: File): Promise<string | null> {
  if (!file.size || file.size > MAX_IMAGE_BYTES)
    return "Choose an image up to 5 MB."
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (byte, i) => bytes[i] === byte
  )
  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  if (
    (file.type === "image/jpeg" && jpeg) ||
    (file.type === "image/png" && png) ||
    (file.type === "image/webp" && webp)
  )
    return null
  return "Choose a valid JPEG, PNG, or WebP image."
}
