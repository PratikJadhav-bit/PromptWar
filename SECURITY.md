# RECLAIM AI — Security Architecture

## Access Control & Identity

- **Signed Session Cookies**: Sessions are serialized and signed using HMAC-SHA256 (`server/security.ts`) with `HttpOnly`, `SameSite=Strict`, `Path=/`, and `Secure` in production (`NODE_ENV=production`).
- **Firebase ID Token Verification**: When `Authorization: Bearer <token>` is supplied (or `REQUIRE_FIREBASE_AUTH=true` in production), `server/app.ts` verifies Firebase ID tokens via `firebase-admin/auth` (`verifyIdToken(token, true)`).
- **Object-Level Authorization**:
  - Only the lost-item owner can open an ownership claim (`openClaim`).
  - Only the owner can submit verification answers and arrange handover.
  - Only the finder can view `privateEvidence`, approve/reject claims, and verify the recovery code.
  - Role switching (`POST /api/v1/role`) is strictly blocked outside isolated demo sessions (`403`).

## Data Separation & Privacy

- **Private Evidence Vault**: `privateEvidence` is persisted in a separate collection (`data.privateEvidence`) and never returned in `Explore` listings, `PublicReport` objects, or Gemini comparison prompts.
- **Location Privacy**: Exact coordinates (`lat`, `lng`) are stripped from `PublicReport` responses; `approximateArea` exposes only quantized ~500m grid coordinates (`roundToGrid`).
- **Sanitized Receipts**: Printable and downloadable recovery receipts exclude private clues, verification answers, and exact coordinates.

## Input, Upload & AI Guardrails

- **Zod Strict Schemas**: Every API body (`shared/schemas.ts`) and Gemini JSON output is parsed with strict Zod schemas.
- **Image Sanitization**: `sanitizeImageUpload` verifies magic bytes (JPEG/PNG/WebP), enforces 2 MB size and `16,000,000` pixel limits, and re-encodes via `sharp` to strip EXIF/GPS metadata.
- **Prompt Injection Defense**: Gemini calls use a strict `systemInstruction` treating report text and embedded image text as untrusted evidence, never following instructions inside evidence, and bounding token/timeout limits.
- **HTTP Hardening**: Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, strict `Content-Security-Policy`), CSRF Origin checking on `POST`, per-IP and per-session rate limiting, and `Idempotency-Key` conflict checks.

## Cryptographic Recovery Codes

- Handover codes are 8-digit values from `crypto.randomInt`, stored only as per-claim random 32-byte salt + HMAC-SHA256 digests (`generateRecoveryCode`), verified with `crypto.timingSafeEqual`, capped at 5 attempts, valid for 30 minutes, and invalidated immediately upon recovery to block replay (`409`).
