// @vitest-environment node
import { expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * The backend's HTML emails load their logo from `{public web URL}/email/logo.png`
 * (lucoenergia/conluz, docs/specs/email.md, EML-002; #481). Nothing in the web app
 * uses the file, so this spec is the only thing that notices it moved or broke.
 * Emails show it at 48×48, so it must be at least twice that for dense screens.
 */

const LOGO_PATH = "public/email/logo.png";
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MIN_SIDE_PX = 96;

it(`email logo: is a PNG of at least ${MIN_SIDE_PX}×${MIN_SIDE_PX} at ${LOGO_PATH}`, () => {
  expect(existsSync(LOGO_PATH), `${LOGO_PATH} is missing`).toBe(true);
  const png = readFileSync(LOGO_PATH);

  expect(png.subarray(0, 8).equals(PNG_SIGNATURE), `${LOGO_PATH} has no PNG signature`).toBe(true);
  // The first chunk is IHDR: length (4 bytes), type (4 bytes), then width and height.
  expect(png.subarray(12, 16).toString("ascii")).toBe("IHDR");
  expect(png.readUInt32BE(16)).toBeGreaterThanOrEqual(MIN_SIDE_PX);
  expect(png.readUInt32BE(20)).toBeGreaterThanOrEqual(MIN_SIDE_PX);
});
