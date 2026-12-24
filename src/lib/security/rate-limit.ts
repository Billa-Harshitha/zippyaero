import crypto from "node:crypto";

interface BucketEntry {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, BucketEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const entry: BucketEntry = { count: 1, resetAt: now + windowMs };
    rateBuckets.set(key, entry);
    return { allowed: true, remaining: maxRequests - 1, resetAt: entry.resetAt };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}

export function clearRateLimitsForTest(): void {
  rateBuckets.clear();
}

export function hashIpAddress(ip: string): string {
  const daySalt = new Date().toISOString().slice(0, 10);
  return crypto.createHash("sha256").update(`${daySalt}:${ip}`).digest("hex").slice(0, 24);
}

const ALLOWED_MAGIC_BYTES: Record<string, (buf: Uint8Array) => boolean> = {
  "application/pdf": (b) =>
    b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46, // %PDF
  "image/png": (b) =>
    b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/jpeg": (b) =>
    b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) =>
    b.length >= 12 &&
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50,
  "application/zip": (b) =>
    b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05),
  "text/plain": (b) => !b.some((byte) => byte === 0x00),
};

export function validateUploadedFileHeader(
  declaredMime: string,
  headerBytes: Uint8Array,
  sizeBytes: number
): { ok: boolean; reason?: string } {
  if (sizeBytes <= 0 || sizeBytes > 52_428_800) {
    return { ok: false, reason: "File size must be between 1 byte and 50 MB." };
  }
  if (declaredMime === "image/svg+xml") {
    return { ok: false, reason: "SVG uploads are blocked for XSS prevention." };
  }
  const checker = ALLOWED_MAGIC_BYTES[declaredMime];
  if (!checker) {
    return { ok: false, reason: `Unsupported file type: ${declaredMime}` };
  }
  if (!checker(headerBytes)) {
    return { ok: false, reason: "File signature does not match declared MIME type." };
  }
  return { ok: true };
}
