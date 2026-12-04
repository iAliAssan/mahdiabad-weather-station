/**
 * Community weather reports service (Feature 3).
 *
 * Residents submit short local weather observations (optionally with
 * a photo). Every submission starts as `pending` and only becomes
 * public after an administrator approves it. Uses the existing
 * GallerySubmission/GalleryImage tables (structure was reserved in
 * the original schema for exactly this purpose).
 *
 * Security: images are re-encoded with sharp (EXIF stripped, pixel
 * limits enforced, random stored names) and are only ever served
 * through the API route for APPROVED submissions.
 *
 * Image storage — three backends behind readReportImage/storeReportImage,
 * picked automatically from the environment (pickImageStorageBackend):
 *  - Netlify (production & deploy previews): Netlify Blobs, a free,
 *    zero-configuration object store that is persistent across
 *    invocations. Production and preview deployments use SEPARATE
 *    stores (report-images / report-images-preview) so test images
 *    never appear on the public site.
 *  - Vercel (production & deploy previews): Vercel Blob (private
 *    access) — blobs are only readable with the store token and are
 *    served exclusively through the API route. Production and
 *    preview use separate key prefixes (reports/ vs reports-preview/)
 *    for the same isolation. Enabled by BLOB_READ_WRITE_TOKEN, which
 *    Vercel sets automatically when a Blob store is connected to the
 *    project.
 *  - Local development (`next dev`, scripts): the local filesystem
 *    under `uploads/reports`, exactly as before.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getStore, type Store } from "@netlify/blobs";
import { del as vercelBlobDel, get as vercelBlobGet, put as vercelBlobPut } from "@vercel/blob";
import { db } from "@/lib/db";

const FS_UPLOAD_DIR = path.join(process.cwd(), "uploads", "reports");
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB upload limit
const MAX_IMAGE_WIDTH = 1280;
const STORED_NAME_RE = /^rep_[a-f0-9]{24}\.jpg$/;

export const REPORT_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  descriptionMin: 5,
  descriptionMax: 500,
  maxImageBytes: MAX_IMAGE_BYTES,
};

/** Strip control characters and trim — safe plain text for React. */
export function sanitizeText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

// ---------------------------------------------------------------------------
// Image storage backends
// ---------------------------------------------------------------------------

/**
 * Which image-storage backend to use, derived purely from the given
 * environment (exported for unit tests):
 *  - "netlify-blobs" — running inside Netlify (NETLIFY=true or the
 *    Blobs context injected into functions);
 *  - "vercel-blob" — BLOB_READ_WRITE_TOKEN present (Vercel sets it
 *    when a Blob store is connected to the project);
 *  - "fs" — everything else (local development, scripts).
 * Netlify markers win when both platforms' variables are present.
 */
export type ImageStorageBackend = "netlify-blobs" | "vercel-blob" | "fs";

export function pickImageStorageBackend(
  env: Record<string, string | undefined> = process.env
): ImageStorageBackend {
  if (env.NETLIFY === "true" || env.NETLIFY_BLOBS_CONTEXT) {
    return "netlify-blobs";
  }
  if (env.BLOB_READ_WRITE_TOKEN && env.BLOB_READ_WRITE_TOKEN.length > 0) {
    return "vercel-blob";
  }
  return "fs";
}

/**
 * True when running inside Netlify (build/function environment).
 * Netlify always sets NETLIFY=true; the extra checks cover function
 * runtimes that expose only the Blobs context object.
 */
function netlifyBlobsAvailable(): boolean {
  return pickImageStorageBackend() === "netlify-blobs";
}

/** True when a Vercel Blob store is connected (token present). */
function vercelBlobAvailable(): boolean {
  return pickImageStorageBackend() === "vercel-blob";
}

/**
 * Key of a report image inside the Vercel Blob store. Production and
 * deploy previews use SEPARATE prefixes, mirroring the two Netlify
 * stores, so moderated test content on a preview can never leak to
 * the public site. Blob names are random (rep_<24 hex>.jpg), so the
 * namespace is all the structure needed.
 */
function vercelBlobKey(storedFileName: string): string {
  const prefix =
    process.env.VERCEL_ENV === "production" ? "reports" : "reports-preview";
  return `${prefix}/${storedFileName}`;
}

/**
 * Site-wide Blobs store for report images. Production and preview
 * deployments are deliberately SEPARATE stores, so moderated test
 * content on a deploy preview can never leak to the public site.
 */
function reportImageStore(): Store {
  const context = process.env.CONTEXT ?? "production";
  const name = context === "production" ? "report-images" : "report-images-preview";
  // `strong` — an image must be readable immediately after upload and
  // right after approval, even across function instances.
  return getStore({ name, consistency: "strong" });
}

/** Buffer → standalone ArrayBuffer (Netlify Blobs BlobInput). */
function bufferToArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(
    buf.byteOffset,
    buf.byteOffset + buf.byteLength
  ) as ArrayBuffer;
}

/**
 * Validate + re-encode an uploaded image buffer. Returns the stored
 * file name and byte size, or throws on invalid input. Re-encoding
 * with sharp also neutralizes any malicious payload in the file.
 */
export async function storeReportImage(
  buf: Buffer,
  declaredMime: string
): Promise<{ storedFileName: string; fileSize: number }> {
  if (buf.byteLength === 0) throw new Error("empty file");
  if (buf.byteLength > MAX_IMAGE_BYTES) throw new Error("file too large");

  const allowedMimes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedMimes.includes(declaredMime)) throw new Error("unsupported type");

  let meta;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new Error("not a valid image");
  }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
    throw new Error("not a valid image");
  }
  if (!meta.width || !meta.height || meta.width < 16 || meta.height < 16) {
    throw new Error("image dimensions too small");
  }

  const storedFileName = `rep_${randomBytes(12).toString("hex")}.jpg`;
  const outBuf = await sharp(buf)
    .rotate() // respect EXIF orientation before stripping metadata
    .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  if (netlifyBlobsAvailable()) {
    const store = reportImageStore();
    // Binary value (ArrayBuffer) — served back as image/jpeg by the
    // report-image route (every stored image is re-encoded to JPEG).
    await store.set(storedFileName, bufferToArrayBuffer(outBuf));
  } else if (vercelBlobAvailable()) {
    // Private blob: only readable with the store token; the report-image
    // route streams it after the database/approval check. Deterministic
    // key (no random suffix) so the name recorded in the DB is the truth.
    await vercelBlobPut(vercelBlobKey(storedFileName), outBuf, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "image/jpeg",
      cacheControlMaxAge: 31536000, // names are random — content immutable
    });
  } else {
    await mkdir(FS_UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(FS_UPLOAD_DIR, storedFileName), outBuf);
  }
  return { storedFileName, fileSize: outBuf.byteLength };
}

/** Read a stored image (name validated against the strict pattern). */
export async function readReportImage(
  storedFileName: string
): Promise<{ buf: Buffer; mime: string } | null> {
  if (!STORED_NAME_RE.test(storedFileName)) return null;
  try {
    if (netlifyBlobsAvailable()) {
      const data = await reportImageStore().get(storedFileName, {
        type: "arrayBuffer",
      });
      if (!data) return null;
      return { buf: Buffer.from(data), mime: "image/jpeg" };
    }
    if (vercelBlobAvailable()) {
      const res = await vercelBlobGet(vercelBlobKey(storedFileName), {
        access: "private",
      });
      if (!res || res.statusCode !== 200 || !res.stream) return null;
      const ab = await new Response(res.stream).arrayBuffer();
      return { buf: Buffer.from(ab), mime: "image/jpeg" };
    }
    const buf = await readFile(path.join(FS_UPLOAD_DIR, storedFileName));
    return { buf, mime: "image/jpeg" };
  } catch {
    return null;
  }
}

/** Delete a stored image file if it exists (best-effort). */
export async function deleteReportImage(storedFileName: string | null): Promise<void> {
  if (!storedFileName || !STORED_NAME_RE.test(storedFileName)) return;
  try {
    if (netlifyBlobsAvailable()) {
      await reportImageStore().delete(storedFileName);
    } else if (vercelBlobAvailable()) {
      await vercelBlobDel(vercelBlobKey(storedFileName));
    } else {
      await unlink(path.join(FS_UPLOAD_DIR, storedFileName));
    }
  } catch {
    // already gone — fine
  }
}

// ---------------------------------------------------------------------------
// Database operations
// ---------------------------------------------------------------------------

export interface CreateReportInput {
  submitterName: string;
  description: string;
  image?: { buf: Buffer; mime: string } | null;
}

export async function createReport(
  input: CreateReportInput
): Promise<{ id: string }> {
  let imageFields: {
    originalFileName: string | null;
    storedFileName: string | null;
    fileSize: number | null;
    mimeType: string | null;
  } = {
    originalFileName: null,
    storedFileName: null,
    fileSize: null,
    mimeType: null,
  };

  if (input.image && input.image.buf.byteLength > 0) {
    const stored = await storeReportImage(input.image.buf, input.image.mime);
    imageFields = {
      originalFileName: "report.jpg",
      storedFileName: stored.storedFileName,
      fileSize: stored.fileSize,
      mimeType: "image/jpeg",
    };
  }

  const row = await db.gallerySubmission.create({
    data: {
      submitterName: input.submitterName,
      description: input.description,
      status: "pending",
      ...imageFields,
    },
  });
  return { id: row.id };
}

export interface PublicReport {
  id: string;
  submitterName: string;
  description: string | null;
  hasImage: boolean;
  imageUrl: string | null;
  submittedAt: string; // ISO
}

/** Latest APPROVED reports for the public homepage section. */
export async function getApprovedReports(limit = 4): Promise<PublicReport[]> {
  const rows = await db.gallerySubmission.findMany({
    where: { status: "approved" },
    orderBy: { submittedAt: "desc" },
    take: Math.min(Math.max(limit, 1), 10),
  });
  return rows.map((r) => ({
    id: r.id,
    submitterName: r.submitterName,
    description: r.description,
    hasImage: Boolean(r.storedFileName),
    imageUrl: r.storedFileName
      ? `/api/site/report-image/${r.storedFileName}`
      : null,
    submittedAt: r.submittedAt.toISOString(),
  }));
}

export interface AdminReportRow {
  id: string;
  submitterName: string;
  contactInfo: string | null;
  description: string | null;
  hasImage: boolean;
  imageUrl: string | null; // moderation UI — works for pending rows too (admin-only route)
  fileSize: number | null;
  mimeType: string | null;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
}

export async function listReportsForAdmin(
  status: "pending" | "approved" | "rejected" | "all"
): Promise<AdminReportRow[]> {
  const rows = await db.gallerySubmission.findMany({
    where: status === "all" ? {} : { status },
    orderBy: { submittedAt: "desc" },
    take: 100,
  });
  return rows.map((r) => ({
    id: r.id,
    submitterName: r.submitterName,
    contactInfo: r.contactInfo,
    description: r.description,
    hasImage: Boolean(r.storedFileName),
    imageUrl: r.storedFileName
      ? `/api/site/report-image/${r.storedFileName}`
      : null,
    fileSize: r.fileSize,
    mimeType: r.mimeType,
    status: r.status,
    submittedAt: r.submittedAt.toISOString(),
    reviewedAt: r.reviewedAt?.toISOString() ?? null,
    reviewNote: r.reviewNote,
  }));
}

export async function reviewReport(
  id: string,
  status: "approved" | "rejected",
  reviewedById: string,
  reviewNote?: string
): Promise<boolean> {
  const row = await db.gallerySubmission.updateMany({
    where: { id },
    data: {
      status,
      reviewedById,
      reviewedAt: new Date(),
      reviewNote: reviewNote ?? null,
    },
  });
  return row.count > 0;
}

export async function deleteReport(id: string): Promise<boolean> {
  const row = await db.gallerySubmission.findUnique({ where: { id } });
  if (!row) return false;
  // Best-effort image deletion — a record must never survive with an
  // orphaned image, and a failed object delete must not block the
  // record deletion (the object is then unreachable from the UI).
  await deleteReportImage(row.storedFileName);
  await db.gallerySubmission.delete({ where: { id } });
  return true;
}

/** Public count of approved reports (used on the admin dashboard). */
export async function countPendingReports(): Promise<number> {
  return db.gallerySubmission.count({ where: { status: "pending" } });
}
