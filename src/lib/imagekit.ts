import ImageKit from "imagekit";

export const IMAGEKIT_URL_ENDPOINT =
  process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ||
  "https://ik.imagekit.io/26ixyvbbnr";

export const IMAGEKIT_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY ||
  "public_QBBVN+1lwKQ2WkVVdCYmlAJ51O4=";

export function getImageKitServer(): ImageKit | null {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey || !privateKey.trim()) {
    return null;
  }

  return new ImageKit({
    publicKey: IMAGEKIT_PUBLIC_KEY,
    privateKey: privateKey.trim(),
    urlEndpoint: IMAGEKIT_URL_ENDPOINT,
  });
}
