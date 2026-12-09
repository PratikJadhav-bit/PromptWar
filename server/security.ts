import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { ImageMetadata } from '../shared/types.js';

export class HttpFault extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function assertCondition(ok: unknown, status: number, message: string): asserts ok {
  if (!ok) {
    throw new HttpFault(status, message);
  }
}

export const uid = (): string => randomBytes(16).toString('hex');
export const digest = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

export function redactSensitive(input: unknown): unknown {
  if (typeof input === 'string') {
    return input.length > 120 ? `${input.slice(0, 48)}…[redacted:${input.length}]` : input;
  }
  if (Array.isArray(input)) {
    return input.map(redactSensitive);
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
      if (/secret|token|password|privateEvidence|hash|salt|code|authorization|cookie|apiKey/i.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitive(v);
      }
    }
    return out;
  }
  return input;
}

export interface SessionPayload {
  demo: boolean;
  space: string;
  role: 'owner' | 'finder';
  user?: string;
  authProvider: 'demo' | 'local' | 'firebase';
  exp: number;
}

export function signSession(payload: SessionPayload, secret: string): string {
  const blob = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(blob).digest('base64url');
  return `${blob}.${sig}`;
}

export function verifySessionCookie(cookieHeader: string | undefined, secret: string): SessionPayload {
  const raw = /(?:^|; *)reclaim=([^;]+)/.exec(cookieHeader || '')?.[1] || '';
  const [blob, sig] = raw.split('.');
  assertCondition(blob && sig, 401, 'Start a workspace session to continue.');
  const expected = createHmac('sha256', secret).update(blob).digest('base64url');
  assertCondition(
    sig.length === expected.length &&
      /^[\w-]+$/.test(sig) &&
      timingSafeEqual(Buffer.from(sig), Buffer.from(expected)),
    401,
    'Session signature is invalid.'
  );
  let parsed: SessionPayload;
  try {
    parsed = JSON.parse(Buffer.from(blob, 'base64url').toString('utf8')) as SessionPayload;
  } catch {
    throw new HttpFault(401, 'Session payload could not be decoded.');
  }
  assertCondition(
    typeof parsed.exp === 'number' && parsed.exp > Date.now(),
    401,
    'Session expired. Please start a fresh session.'
  );
  return parsed;
}

export function generateRecoveryCode(): {
  code: string;
  salt: string;
  hash: string;
  expiresAt: string;
} {
  const code = String(randomInt(10_000_000, 100_000_000));
  const salt = randomBytes(32).toString('hex');
  const hash = createHmac('sha256', salt).update(code).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
  return { code, salt, hash, expiresAt };
}

export function verifyRecoveryCode(code: string, salt: string, expectedHash: string): boolean {
  const computed = createHmac('sha256', salt).update(code.trim()).digest();
  const target = Buffer.from(expectedHash, 'hex');
  if (computed.length !== target.length) return false;
  return timingSafeEqual(computed, target);
}

export class RateLimiter {
  private buckets = new Map<string, { until: number; count: number }>();

  check(key: string, maxPerMinute: number): void {
    const now = Date.now();
    let entry = this.buckets.get(key);
    if (!entry || now >= entry.until) {
      entry = { until: now + 60_000, count: 0 };
      this.buckets.set(key, entry);
    }
    if (this.buckets.size > 10_000) {
      for (const [k, v] of this.buckets) {
        if (v.until <= now) this.buckets.delete(k);
      }
      assertCondition(this.buckets.size <= 20_000, 503, 'Rate limiter busy. Please retry.');
    }
    entry.count += 1;
    assertCondition(entry.count <= maxPerMinute, 429, 'Too many requests. Wait a minute before retrying.');
  }
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

function matchesMagicBytes(buf: Buffer, declaredFormat: 'png' | 'jpeg' | 'webp'): boolean {
  if (buf.length < 12) return false;
  if (declaredFormat === 'png') return buf.subarray(0, 8).equals(PNG_MAGIC);
  if (declaredFormat === 'jpeg') return buf.subarray(0, 3).equals(JPEG_MAGIC);
  if (declaredFormat === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export async function sanitizeImageUpload(
  dataUrl: string | null | undefined
): Promise<{ image: string; meta?: ImageMetadata }> {
  if (!dataUrl) {
    return { image: '' };
  }
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  assertCondition(match, 400, 'Upload a JPEG, PNG, or WebP image.');
  const declared = match[1] as 'png' | 'jpeg' | 'webp';
  const rawBuffer = Buffer.from(match[2] ?? '', 'base64');
  assertCondition(rawBuffer.length > 0 && rawBuffer.length <= 2_097_152, 413, 'Image must be under 2 MB.');
  assertCondition(matchesMagicBytes(rawBuffer, declared), 400, 'Image file signature does not match its declared type.');

  try {
    const sharpMod = (await import('sharp')).default;
    const image = sharpMod(rawBuffer, { limitInputPixels: 16_000_000, failOn: 'error' });
    const meta = await image.metadata();
    assertCondition(
      meta.format === declared && !meta.pages && (meta.width ?? 0) <= 6000 && (meta.height ?? 0) <= 6000,
      400,
      'Invalid or unsupported image dimensions.'
    );
    // Re-encoding to JPEG without .withMetadata() strips EXIF/GPS/camera metadata safely
    const { data, info } = await image
      .rotate()
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 76, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });

    return {
      image: `data:image/jpeg;base64,${data.toString('base64')}`,
      meta: {
        mimeType: 'image/jpeg',
        width: info.width,
        height: info.height,
        bytes: info.size,
        exifStripped: true,
      },
    };
  } catch (err) {
    if (err instanceof HttpFault) throw err;
    throw new HttpFault(400, 'Image could not be decoded safely.');
  }
}

export function securityHeaders(prod: boolean) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (prod) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' https://maps.googleapis.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://maps.gstatic.com https://maps.googleapis.com",
        "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://maps.googleapis.com",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );
    next();
  };
}
