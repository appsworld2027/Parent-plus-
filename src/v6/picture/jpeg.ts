// The picture that is shared, drawn again: at most 1080 on the longest side, as a JPEG made from the points alone, so place, time and phone are gone. The original never leaves the phone.
import { CLASS_REVIEW_LIMITS } from '../../contracts/classReview';

/** What the check step has in front of it: a photo, or the video that stands still. */
export type Grabbed = { image: CanvasImageSource; width: number; height: number };
export type Picture = { bytes: Uint8Array; /** In memory; give it back with URL.revokeObjectURL. */ url: string };
export const smallSize = (width: number, height: number) => { const k = Math.min(1, CLASS_REVIEW_LIMITS.pictureLongestSide / Math.max(width, height)); return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) }; };
/** null: it cannot be done here, and then nothing is shared. */
export async function drawPicture({ image, width, height }: Grabbed): Promise<Picture | null> {
  if (typeof document === 'undefined' || !(width > 0 && height > 0)) return null;
  const canvas = document.createElement('canvas'), pen = canvas.getContext?.('2d'); if (!pen) return null; Object.assign(canvas, smallSize(width, height));
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', 0.84)), bytes = blob && new Uint8Array(await blob.arrayBuffer());
  // A browser that cannot write a JPEG gives another kind without saying so.
  if (!blob || !bytes || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.length > CLASS_REVIEW_LIMITS.pictureBytes) return null;
  return { bytes, url: URL.createObjectURL(blob) };
}
