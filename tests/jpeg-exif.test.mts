/**
 * Checks the EXIF copy that keeps a resized farm photo locatable. Run with `npm test`.
 *
 * node:test + node:assert, matching the other suites. Imports are relative because Node does not
 * read tsconfig `paths`.
 *
 * Worth testing because the failure is silent and remote. Resizing happens in the browser, the
 * coordinates are read later by the backend, and a splice that produced a subtly wrong JPEG would
 * not throw anywhere — the photo would upload, display correctly, and simply have no GPS, which
 * surfaces days later as farms sitting at no location. The pixels being right is not evidence that
 * the metadata survived.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { readExifSegment, writeExifSegment } from "../src/lib/media/jpeg-exif.ts";

const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];

/** APP0/JFIF, which every canvas-encoded JPEG carries. */
function app0(): number[] {
  const payload = [0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  const length = payload.length + 2;
  return [0xff, 0xe0, (length >> 8) & 0xff, length & 0xff, ...payload];
}

/** An APP1 segment carrying the `Exif\0\0` identifier and [marker] as stand-in EXIF content. */
function exifApp1(marker: number[]): number[] {
  const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...marker];
  const length = payload.length + 2;
  return [0xff, 0xe1, (length >> 8) & 0xff, length & 0xff, ...payload];
}

/** An APP1 that is NOT EXIF — XMP uses the same marker, and must not be mistaken for it. */
function xmpApp1(): number[] {
  const payload = [0x68, 0x74, 0x74, 0x70, 0x3a, 0x2f, 0x2f, 0x6e, 0x73];
  const length = payload.length + 2;
  return [0xff, 0xe1, (length >> 8) & 0xff, length & 0xff, ...payload];
}

/** Start of Scan plus some compressed bytes — nothing after this may be searched for segments. */
function scan(): number[] {
  return [0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x12, 0x34, 0x56];
}

const bytes = (...parts: number[][]) => new Uint8Array(parts.flat());

describe("readExifSegment", () => {
  test("finds the EXIF segment in a camera-style JPEG", () => {
    const jpeg = bytes(SOI, app0(), exifApp1([0xaa, 0xbb]), scan(), EOI);

    const found = readExifSegment(jpeg);

    assert.ok(found, "expected an EXIF segment");
    assert.deepEqual(Array.from(found), exifApp1([0xaa, 0xbb]));
  });

  test("returns null when the photo carries no EXIF", () => {
    // The ordinary case for screenshots, downloads, and anything a privacy setting has stripped.
    const jpeg = bytes(SOI, app0(), scan(), EOI);

    assert.equal(readExifSegment(jpeg), null);
  });

  test("does not mistake an XMP APP1 for EXIF", () => {
    const jpeg = bytes(SOI, app0(), xmpApp1(), scan(), EOI);

    assert.equal(readExifSegment(jpeg), null);
  });

  test("stops at the scan rather than searching compressed data", () => {
    // A zero-payload SOS followed by bytes that are byte-for-byte a valid EXIF APP1. Everything
    // after SOS is compressed image data and must not be parsed as metadata: a reader that carried
    // on would return this, and the "coordinates" would be pixels.
    const jpeg = bytes(SOI, app0(), [0xff, 0xda, 0x00, 0x02], exifApp1([0xfa, 0xce]), EOI);

    assert.equal(readExifSegment(jpeg), null);
  });

  test("returns null for input that is not a JPEG", () => {
    assert.equal(readExifSegment(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null);
    assert.equal(readExifSegment(new Uint8Array([])), null);
  });
});

describe("writeExifSegment", () => {
  test("puts EXIF into a canvas-style JPEG, after APP0", () => {
    const resized = bytes(SOI, app0(), scan(), EOI);
    const exif = new Uint8Array(exifApp1([0x01, 0x02]));

    const result = writeExifSegment(resized, exif);

    // APP0 must still precede APP1, which is the order the specification asks for.
    assert.deepEqual(
      Array.from(result),
      [...SOI, ...app0(), ...exifApp1([0x01, 0x02]), ...scan(), ...EOI],
    );
  });

  test("what is written can be read back", () => {
    const resized = bytes(SOI, app0(), scan(), EOI);
    const exif = new Uint8Array(exifApp1([0x09, 0x08, 0x07]));

    const roundTripped = readExifSegment(writeExifSegment(resized, exif));

    assert.deepEqual(Array.from(roundTripped!), Array.from(exif));
  });

  test("replaces an existing EXIF block instead of adding a second", () => {
    const resized = bytes(SOI, app0(), exifApp1([0xde, 0xad]), scan(), EOI);
    const exif = new Uint8Array(exifApp1([0xbe, 0xef]));

    const result = writeExifSegment(resized, exif);

    assert.deepEqual(
      Array.from(result),
      [...SOI, ...app0(), ...exifApp1([0xbe, 0xef]), ...scan(), ...EOI],
      "two EXIF blocks would leave the coordinates depending on which one a reader takes",
    );
  });

  test("handles a JPEG with no APP0 by writing directly after SOI", () => {
    const resized = bytes(SOI, scan(), EOI);
    const exif = new Uint8Array(exifApp1([0x11]));

    const result = writeExifSegment(resized, exif);

    assert.deepEqual(Array.from(result), [...SOI, ...exifApp1([0x11]), ...scan(), ...EOI]);
  });

  test("leaves non-JPEG input alone rather than corrupting it", () => {
    const notJpeg = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

    const result = writeExifSegment(notJpeg, new Uint8Array(exifApp1([0x00])));

    assert.deepEqual(Array.from(result), [0x89, 0x50, 0x4e, 0x47]);
  });
});
