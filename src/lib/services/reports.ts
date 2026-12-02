/**
 * Community weather reports service (Feature 3).
 *
 * Residents submit short local weather observations (optionally with
 * a photo). Every submission starts as `pending` and only becomes
 * public after an administrator approves it. Uses the existing
 * GallerySubmission/GalleryImage tables.
 *
 * Storage: Cloudflare R2 (binding R2). Files are validated by magic
 * bytes (JPEG/PNG/WebP only — no SVG or active content), size-capped,
 * stored under a random name that matches a strict pattern (no path
 * traversal), and served ONLY through the API route for APPROVED
 * submissions. For JPEG uploads the APPn/COM metadata segments are
 * stripped in pure JS (removes EXIF incl. GPS coordinates — same
 * privacy promise as the previous sharp re-encode). Note: without
 * pixel re-encoding on Workers, photos captured with an EXIF
 * orientation flag may appear rotated; the flag is removed together
 * with EXIF.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "@/lib/db";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB upload limit
const STORED_NAME_RE = /^rep_[a-f0-9]{24}\.(jpg|png|webp)$/;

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
// Image storage on Cloudflare R2
// ---------------------------------------------------------------------------

interface R2BucketLike {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: Record<string, string> }): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(key: string): Promise<void>;
}

interface R2ObjectBodyLike {
  // R2's R2ObjectBody exposes `arrayBuffer()` (its `body` is a
  // ReadableStream — NOT an ArrayBuffer).
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: Record<string, string>;
}

/** Cloudflare context for the current request (throws in plain Node). */
function requireR2Bucket(): R2BucketLike {
  let ctx: { env?: { R2?: R2BucketLike } } | null;
  try {
    ctx = getCloudflareContext() as { env?: { R2?: R2BucketLike } } | null;
  } catch {
    throw new Error(
      "R2 bucket is only available inside the Cloudflare Worker (wrangler dev / production). Run local previews with `bun run preview`. See docs/DEPLOYMENT.md — Cloudflare section."
    );
  }
  const bucket = ctx?.env?.R2;
  if (!bucket) {
    throw new Error(
      "R2 bucket binding (R2) is not configured. See docs/DEPLOYMENT.md — Cloudflare section."
    );
  }
  return bucket;
}

function randomHex(len: number): string {
  const bytes = new Uint8Array(len / 2);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

interface SniffedType {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
}

/** Detect the real image type from magic bytes (never trust the header). */
function sniffImage(buf: Uint8Array): SniffedType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && // "RIFF"
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50 // "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

const ALLOWED_MIMES: SniffedType["mime"][] = ["image/jpeg", "image/png", "image/webp"];

/**
 * Remove metadata segments from a JPEG (APPn + COM markers) so EXIF —
 * including GPS coordinates — is not stored or served. Pure JS, no
 * re-encoding: entropy-coded pixel data is copied untouched.
 */
function stripJpegMetadata(buf: Uint8Array): Uint8Array {
  try {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
    const segments: Uint8Array[] = [buf.subarray(0, 2)]; // SOI
    let i = 2;
    while (i + 4 <= buf.length) {
      if (buf[i] !== 0xff) return buf; // desync — bail out, keep original
      const marker = buf[i + 1];
      if (marker === 0xd9 || marker === 0xda) break; // EOI | SOS
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2; // standalone markers
        continue;
      }
      const len = (buf[i + 2] << 8) | buf[i + 3];
      if (len < 2 || i + 2 + len > buf.length) return buf;
      const isMeta =
        marker === 0xfe || (marker >= 0xe0 && marker <= 0xef); // COM | APPn
      if (!isMeta) segments.push(buf.subarray(i, i + 2 + len));
      i += 2 + len;
    }
    if (i + 1 >= buf.length || buf[i] !== 0xff) return buf;
    const marker = buf[i + 1];
    if (marker !== 0xda) return buf; // expected SOS
    // Copy from SOS to the end (scan data + EOI).
    segments.push(buf.subarray(i));
    const total = segments.reduce((n, s) => n + s.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const s of segments) {
      out.set(s, off);
      off += s.length;
    }
    return out;
  } catch {
    return buf;
  }
}

/**
 * Validate + store an uploaded image in R2. Returns the stored object
 * name and byte size, or throws on invalid input. Validation is purely
 * magic-byte based (declared MIME must match) and metadata is stripped
 * from JPEGs.
 */
export async function storeReportImage(
  buf: Buffer | Uint8Array,
  declaredMime: string
): Promise<{ storedFileName: string; fileSize: number; mimeType: string }> {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (bytes.byteLength === 0) throw new Error("empty file");
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new Error("file too large");
  if (!ALLOWED_MIMES.includes(declaredMime as SniffedType["mime"])) {
    throw new Error("unsupported type");
  }

  const sniffed = sniffImage(bytes);
  if (!sniffed || sniffed.mime !== declaredMime) throw new Error("not a valid image");

  const payload = sniffed.ext === "jpg" ? stripJpegMetadata(bytes) : bytes;

  const storedFileName = `rep_${randomHex(24)}.${sniffed.ext}`;
  const bucket = requireR2Bucket();
  await bucket.put(storedFileName, payload, {
    httpMetadata: { "content-type": sniffed.mime },
  });
  return {
    storedFileName,
    fileSize: payload.byteLength,
    mimeType: sniffed.mime,
  };
}

/** Read a stored image from R2 (name validated against the strict pattern). */
export async function readReportImage(
  storedFileName: string,
  expectedMime?: string | null
): Promise<{ buf: Uint8Array; mime: string } | null> {
  if (!STORED_NAME_RE.test(storedFileName)) return null;
  try {
    const bucket = requireR2Bucket();
    const obj = await bucket.get(storedFileName);
    if (!obj) return null;
    const bytes = new Uint8Array(await obj.arrayBuffer());
    const sniffed = sniffImage(bytes);
    const mime =
      (expectedMime && ALLOWED_MIMES.includes(expectedMime as SniffedType["mime"])
        ? expectedMime
        : null) ?? sniffed?.mime ?? "application/octet-stream";
    return { buf: bytes, mime };
  } catch {
    return null;
  }
}

/** Delete a stored image object if it exists (best-effort). */
export async function deleteReportImage(storedFileName: string | null): Promise<void> {
  if (!storedFileName || !STORED_NAME_RE.test(storedFileName)) return;
  try {
    const bucket = requireR2Bucket();
    await bucket.delete(storedFileName);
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
      mimeType: stored.mimeType,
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
    imageUrl: r.storedFileName ? `/api/site/report-image/${r.storedFileName}` : null,
    submittedAt: r.submittedAt.toISOString(),
  }));
}

export interface AdminReportRow {
  id: string;
  submitterName: string;
  contactInfo: string | null;
  description: string | null;
  hasImage: boolean;
  imageUrl: string | null; // admin may preview pending images too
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
    imageUrl: r.storedFileName ? `/api/site/report-image/${r.storedFileName}?admin=1` : null,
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
  await deleteReportImage(row.storedFileName);
  await db.gallerySubmission.delete({ where: { id } });
  return true;
}

/** Public count of approved reports (used on the admin dashboard). */
export async function countPendingReports(): Promise<number> {
  return db.gallerySubmission.count({ where: { status: "pending" } });
}
