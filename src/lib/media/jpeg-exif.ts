/**
 * Copying a JPEG's EXIF block from one file to another.
 *
 * Resizing a photo through a canvas produces correct pixels and throws everything else away — and
 * for a farm photo the "everything else" is the GPS fix that locates the plot. The backend reads
 * those coordinates out of the uploaded bytes (MediaService.extractGps), and FarmMapper falls back
 * to reading them in the browser, so a resized photo with no EXIF is a farm at nowhere.
 *
 * So the resized image gets the ORIGINAL file's EXIF segment spliced back in, and the server keeps
 * extracting coordinates from the bytes exactly as it does today. Nothing downstream changes, and
 * the coordinates stay server-extracted rather than becoming a number the client asserts.
 *
 * ## Only what is needed
 *
 * This is not a JPEG parser. It finds one segment and copies it, because that is the whole job —
 * a library that can rewrite EXIF would be several hundred kilobytes to move nineteen bytes of
 * latitude. `exifr` is already a dependency but reads only; it cannot write.
 */

/** Start of Image. Every JPEG begins with these two bytes. */
const SOI = 0xffd8;
/** APP1, the marker EXIF lives under. */
const APP1 = 0xffe1;
/** APP0 (JFIF), which canvas-produced JPEGs carry and which must stay ahead of APP1. */
const APP0 = 0xffe0;
/** Start of Scan — compressed data follows, so any segment search must stop here. */
const SOS = 0xffda;

/** `Exif\0\0`, the payload prefix that distinguishes an EXIF APP1 from an XMP one. */
const EXIF_ID = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];

function readU16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function isExifApp1(bytes: Uint8Array, segmentStart: number): boolean {
  // marker (2) + length (2), then the identifier.
  const payload = segmentStart + 4;
  return EXIF_ID.every((byte, i) => bytes[payload + i] === byte);
}

/**
 * Returns the complete EXIF APP1 segment — marker, length and payload — or null when the file has
 * none. A photo with no EXIF is normal (screenshots, downloads, most PNGs re-saved as JPEG); the
 * caller simply uploads the resized image as it is.
 */
export function readExifSegment(jpeg: Uint8Array): Uint8Array | null {
  if (jpeg.length < 4 || readU16(jpeg, 0) !== SOI) return null;

  let offset = 2;
  // Segments run marker(2) + length(2) + payload(length-2), until the scan data begins.
  while (offset + 4 <= jpeg.length) {
    const marker = readU16(jpeg, offset);
    if (marker === SOS || (marker & 0xff00) !== 0xff00) return null;

    const length = readU16(jpeg, offset + 2);
    // A length below 2 cannot describe its own field: the file is malformed, so stop rather than
    // loop forever on a zero-width segment.
    if (length < 2) return null;

    const end = offset + 2 + length;
    if (end > jpeg.length) return null;

    if (marker === APP1 && isExifApp1(jpeg, offset)) {
      return jpeg.slice(offset, end);
    }
    offset = end;
  }
  return null;
}

/**
 * Inserts [exifSegment] into [jpeg], immediately after SOI and after any APP0 the encoder wrote.
 *
 * Order matters: the JPEG specification wants APP0 before APP1, and decoders that assume it exist.
 * A canvas-encoded JPEG has an APP0 and no APP1, so in practice this places EXIF directly after it.
 *
 * Any APP1 already present is replaced rather than duplicated — two EXIF blocks is a file whose
 * coordinates depend on which one the reader happens to take.
 */
export function writeExifSegment(jpeg: Uint8Array, exifSegment: Uint8Array): Uint8Array {
  if (jpeg.length < 2 || readU16(jpeg, 0) !== SOI) return jpeg;

  let insertAt = 2;
  let existingExif: { start: number; end: number } | null = null;

  let offset = 2;
  while (offset + 4 <= jpeg.length) {
    const marker = readU16(jpeg, offset);
    if (marker === SOS || (marker & 0xff00) !== 0xff00) break;

    const length = readU16(jpeg, offset + 2);
    if (length < 2) break;
    const end = offset + 2 + length;
    if (end > jpeg.length) break;

    if (marker === APP0) insertAt = end;
    if (marker === APP1 && isExifApp1(jpeg, offset)) existingExif = { start: offset, end };

    offset = end;
  }

  const withoutExif = existingExif
    ? concat(jpeg.slice(0, existingExif.start), jpeg.slice(existingExif.end))
    : jpeg;

  // Removing an earlier segment shifts the insertion point back by its length.
  const adjustedInsertAt =
    existingExif && existingExif.end <= insertAt
      ? insertAt - (existingExif.end - existingExif.start)
      : insertAt;

  return concat(
    withoutExif.slice(0, adjustedInsertAt),
    exifSegment,
    withoutExif.slice(adjustedInsertAt),
  );
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
