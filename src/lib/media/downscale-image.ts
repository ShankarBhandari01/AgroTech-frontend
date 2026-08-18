import { readExifSegment, writeExifSegment } from "./jpeg-exif";

/**
 * Shrinks an oversized photo in the browser before it is uploaded.
 *
 * ## Why this exists
 *
 * Uploads go to `/api/proxy/*`, which runs as a Vercel serverless function, and Vercel refuses a
 * request body over ~4.5 MB at the edge — the function never runs, so the browser gets a bare 413
 * and the backend never sees the request at all. A modern phone camera clears that limit routinely,
 * which is why farm-photo uploads from the field were failing while the server logs stayed empty.
 *
 * Raising a limit somewhere is not available as a fix: the ceiling belongs to the hosting platform.
 * The photo has to be smaller before it is sent.
 *
 * ## What it does not do
 *
 * A photo already under [PASSTHROUGH_BYTES] is returned untouched — not re-encoded, not re-drawn.
 * Re-encoding is lossy and strips metadata, so it is worth doing only to a file that cannot be
 * uploaded as it is. Most photos take this path.
 *
 * When a resize does happen the original EXIF block is copied across (see ./jpeg-exif), because the
 * GPS fix inside it is what locates the farm — the server reads those coordinates out of the
 * uploaded bytes, and a resized photo without them is a farm at nowhere.
 */

/** Comfortably under Vercel's ~4.5 MB body cap, leaving room for multipart framing. */
export const PASSTHROUGH_BYTES = 3.5 * 1024 * 1024;

/** Long edge of the resized image. Plenty for reviewing a field; far below any phone's sensor. */
const MAX_EDGE = 2048;

/** Above this, decoding the image is itself the risk. Well clear of any phone camera output. */
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

const JPEG_QUALITY = 0.85;

export interface DownscaleResult {
  file: File;
  /** False when the file was small enough to send untouched. */
  resized: boolean;
  /** True when a resize happened AND the original carried EXIF that was carried over. */
  exifPreserved: boolean;
}

/**
 * Returns a file small enough to upload, or throws if it cannot make one.
 *
 * Only JPEG is resized. PNG carries no EXIF, so a PNG farm photo has no coordinates to protect and
 * no camera produces one — an oversized PNG is a screenshot or an export, and telling the person
 * that is more use than silently re-encoding it to JPEG behind their back.
 */
export async function downscaleForUpload(file: File): Promise<DownscaleResult> {
  if (file.size <= PASSTHROUGH_BYTES) {
    return { file, resized: false, exifPreserved: false };
  }

  // Refused before reading rather than after: resizing decodes the whole image into memory, and a
  // file this size on the mid-range Android a field worker is holding takes the tab down with it.
  // A dead tab loses whatever they had already typed into the form.
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error(
      `This photo is ${formatMb(file.size)}, which is too large to process on the device. ` +
        `Please take a new photo, or choose one under ${formatMb(MAX_SOURCE_BYTES)}.`,
    );
  }

  if (file.type !== "image/jpeg") {
    throw new Error(
      `This ${file.type === "image/png" ? "PNG" : "image"} is ${formatMb(file.size)} and cannot be ` +
        `resized automatically. Please upload a JPEG photo, or one under ${formatMb(PASSTHROUGH_BYTES)}.`,
    );
  }

  const original = new Uint8Array(await file.arrayBuffer());

  // imageOrientation: "none" leaves the pixels exactly as stored, which is what makes copying the
  // original EXIF safe. Were the browser to apply the orientation tag while drawing, the copied
  // tag would tell every later reader to rotate an image that had already been rotated.
  const bitmap = await createImageBitmap(file, { imageOrientation: "none" });

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image for upload.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  if (!blob) throw new Error("Could not prepare the image for upload.");

  const exif = readExifSegment(original);
  const resizedBytes = new Uint8Array(await blob.arrayBuffer());
  const finalBytes = exif ? writeExifSegment(resizedBytes, exif) : resizedBytes;

  // Vanishingly unlikely — a 2048px JPEG is well under the cap — but a file that is still too big
  // must not be sent, or the person gets the bare 413 this whole function exists to prevent.
  if (finalBytes.byteLength > PASSTHROUGH_BYTES) {
    throw new Error(
      `This photo is still ${formatMb(finalBytes.byteLength)} after resizing. ` +
        `Please use a smaller photo.`,
    );
  }

  // Sliced into its own ArrayBuffer rather than passed directly: a Uint8Array is a view, and File
  // takes the whole underlying buffer, so a view with an offset would carry bytes that are not part
  // of the image.
  const imageBuffer = finalBytes.buffer.slice(
    finalBytes.byteOffset,
    finalBytes.byteOffset + finalBytes.byteLength,
  ) as ArrayBuffer;

  return {
    file: new File([imageBuffer], file.name, { type: "image/jpeg", lastModified: file.lastModified }),
    resized: true,
    exifPreserved: exif !== null,
  };
}

export function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
