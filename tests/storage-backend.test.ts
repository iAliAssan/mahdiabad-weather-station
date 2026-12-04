/**
 * Image-storage backend selection (see src/lib/services/reports.ts).
 *
 * pickImageStorageBackend is a pure function of the environment, so the
 * platform matrix is easy to verify without touching any real store:
 *  - Netlify sets NETLIFY=true (or injects NETLIFY_BLOBS_CONTEXT into
 *    functions) → Netlify Blobs;
 *  - Vercel sets BLOB_READ_WRITE_TOKEN when a Blob store is connected
 *    to the project → Vercel Blob;
 *  - nothing set (local dev) → filesystem under uploads/reports.
 */
import { describe, expect, test } from "bun:test";
import { pickImageStorageBackend } from "@/lib/services/reports";

describe("image storage backend selection", () => {
  test("local development (no platform markers) → filesystem", () => {
    expect(pickImageStorageBackend({})).toBe("fs");
  });

  test("empty-string BLOB_READ_WRITE_TOKEN is treated as unset", () => {
    expect(pickImageStorageBackend({ BLOB_READ_WRITE_TOKEN: "" })).toBe("fs");
  });

  test("NETLIFY=true → Netlify Blobs", () => {
    expect(
      pickImageStorageBackend({ NETLIFY: "true" })
    ).toBe("netlify-blobs");
  });

  test("NETLIFY_BLOBS_CONTEXT (function runtime) → Netlify Blobs", () => {
    expect(
      pickImageStorageBackend({ NETLIFY_BLOBS_CONTEXT: "{}" })
    ).toBe("netlify-blobs");
  });

  test("BLOB_READ_WRITE_TOKEN (Vercel Blob store connected) → Vercel Blob", () => {
    expect(
      pickImageStorageBackend({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_…" })
    ).toBe("vercel-blob");
  });

  test("Netlify markers win when both platforms' variables are present", () => {
    expect(
      pickImageStorageBackend({
        NETLIFY: "true",
        BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_…",
      })
    ).toBe("netlify-blobs");
  });
});
