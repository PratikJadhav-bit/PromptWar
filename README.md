# RECLAIM AI — Digital Lost & Found Detective Agency

> **EVERY LOST ITEM HAS A STORY. LET'S GIVE IT A HAPPY ENDING.**

RECLAIM AI is an AI-powered Lost & Found investigation platform built for **PromptWars × NIAT Aurora**. Instead of manually scrolling unstructured bulletin boards, users open a case and let specialized autonomous agents extract **Item DNA**, evaluate spatial/temporal context, rank explainable leads on the **Live Detective Wall**, generate non-leaking ownership verification questions, and coordinate safe recovery via expiring single-use handover codes.

---

## 1. Official Problem Statement

Develop an AI-powered Lost & Found platform that intelligently matches lost and found items using images, descriptions, timestamps, and locations. The system autonomously identifies potential matches, verifies ownership through relevant questions, notifies users, and facilitates item recovery through an agentic workflow.

---

## 2. Implemented Features

- **Editorial Landing & 6-Scene Scroll Storytelling (`src/views/LandingView.tsx`, `src/components/HeroSection.tsx`, `src/components/ScrollStorySection.tsx`)**: Asymmetric neo-brutalist hero with interactive 6-item evidence desk and pointer/keyboard magnifying glass, followed by a clearly labeled illustrative 6-scene missing backpack case study (`prefers-reduced-motion` compliant, zero scroll hijacking).
- **The Live Detective Wall (`src/components/DetectiveWall.tsx`)**: Interactive investigation board displaying lost/found pairs, animated SVG evidence threads, separated **Match Score** vs. **Evidence Coverage**, explicit contradictions and missing signals, selectable evidence nodes, focus toggle, accessible linear text mode, and responsive mobile layout.
- **Item DNA (`src/components/ItemDnaCard.tsx`)**: Fingerprint-inspired SVG visual encoding and structured breakdown of category, brand, color palette, material, shape, markings, visible wear, accessories, and uncertain traits.
- **Recovery Radar (`src/components/RecoveryRadar.tsx`)**: Privacy-preserving approximate zone intelligence (~500m grid quantization) using Google Maps Static API when `GOOGLE_MAPS_API_KEY` is configured, or a clearly labeled schematic Haversine radar fallback.
- **My Cases Bento Dashboard (`src/views/CasesDashboardView.tsx`)**: Active investigations, potential leads, verification requests, recovered counts, case progress bars, notifications, and orchestrator event stream.
- **Guided Lost & Found Intake (`src/views/ReportFormView.tsx`)**: 3-step accessible intake with client-side image resizing, server-side Sharp EXIF stripping & magic-byte validation, campus zone presets, and public-only session draft autosave.
- **Explore Case Files (`src/views/ExploreView.tsx`)**: Keyword search, type/category/zone/date filters, sorting, and pagination using strictly public report fields.
- **Ownership Verification & Recovery Center (`src/views/VerificationRecoveryView.tsx`, `src/components/ReunitedBanner.tsx`)**: Protected Q&A (2–4 questions, 3-attempt limit), finder-only protected evidence inspection with AI/deterministic advisory assessment (never auto-approved), safe handover scheduling, HMAC-hashed 8-digit expiring single-use codes, and backend-confirmed **REUNITED** celebration with printable & downloadable sanitized receipts.
- **Notifications & Settings (`src/views/NotificationsView.tsx`, `src/views/SettingsView.tsx`)**: Deduplicated persisted notifications, profile & privacy preferences, live Google integration status transparency, and sign-out.

---

## 3. Autonomous Agentic Workflow

1. **Intake (`server/workflow.ts`)**: Validates report via Zod, isolates `privateEvidence`, validates & strips EXIF from uploaded images (`server/security.ts`).
2. **Vision Agent (`server/agents/gemini.ts`, `server/agents/orchestrator.ts`)**: Extracts strict schema-validated `ItemDNA` using `@google/genai` multimodal vision (or reuses cached DNA / falls back to heuristic text DNA without inflating visual score).
3. **Context Agent (`server/agents/context.ts`)**: Filters eligible opposite-type open reports, computes Haversine proximity, temporal plausibility, and contradictions.
4. **Matching Agent (`server/agents/context.ts`, `server/agents/orchestrator.ts`)**: Applies configurable weights (`35%` Visual, `25%` Description, `15%` Location, `15%` Time, `10%` Attributes), caps bounded Gemini semantic calls at 3 per investigation, and classifies scores (`85–100` Strong, `65–84` Possible, `<65` Low-priority).
5. **Notification Agent (`server/workflow.ts`)**: Generates deduplicated per-user alerts (`digest(userId:dedupKey)`).
6. **Verification Agent (`server/agents/verification.ts`)**: Generates 2–4 protected ownership questions without leaking finder clues and combines deterministic token overlap with bounded Gemini semantic assessment while always requiring manual finder approval.
7. **Recovery Agent (`server/security.ts`, `server/workflow.ts`)**: Mints 8-digit CSPRNG codes stored as salted HMAC-SHA256 digests with 30-minute expiry, 5-attempt cap, and atomic replay protection.

---

## 4. Google Services Integration

| Google Service | Implementation | Fallback / Local Mode |
| --- | --- | --- |
| **Google Gemini (`@google/genai`)** | Multimodal Vision Item DNA extraction, bounded semantic comparison, verification question generation, and advisory answer assessment in `server/agents/gemini.ts` | Deterministic lexical/token scoring & heuristic DNA when `GEMINI_API_KEY` is unset |
| **Cloud Firestore (`firebase-admin`)** | `FirestoreStore` in `server/store.ts` with versioned optimistic transactions across subcollections (`STORE=firestore`) | Atomic file-backed `LocalStore` in dev & `MemoryStore` in tests |
| **Firebase Authentication** | ID token verification (`verifyIdToken(token, true)`) in `server/app.ts` when Bearer token or `REQUIRE_FIREBASE_AUTH=true` is configured | HMAC-signed `HttpOnly` `SameSite=Strict` session cookies |
| **Google Cloud Storage** | Optional private sanitized JPEG upload via `uploadPrivateMediaToGcs` when `GCS_BUCKET` is set | Inline sanitized JPEG storage |
| **Google Maps Platform** | Static zone preview in `src/components/RecoveryRadar.tsx` when `GOOGLE_MAPS_API_KEY` is set | Clearly labeled Schematic Haversine Radar |
| **Google Cloud Run** | Multi-stage `Dockerfile`, non-root user, `0.0.0.0:$PORT`, `/healthz`, SPA routing | Runs locally on `http://localhost:8080` |

---

## 5. Official Judging Criteria Mapping

| Criterion | Implementation Files | Automated Verification |
| --- | --- | --- |
| **1. Code Quality** | `shared/types.ts`, `shared/schemas.ts`, `server/store.ts`, `server/agents/*.ts`, `src/**` | `npm run check` (`tsc --noEmit` strict mode) |
| **2. Security** | `server/security.ts`, `server/app.ts`, `server/workflow.ts`, `SECURITY.md` | `tests/api.test.ts` (401/403/404/409/410 checks, CSRF origin check, upload magic-byte & leakage assertions) |
| **3. Efficiency** | `vite.config.ts`, `server/agents/orchestrator.ts` (candidate pre-screening, cached DNA, max 3 Gemini calls), `server/security.ts` (800px Sharp compression) | `npm run build` bundle report & orchestrator tests in `tests/agents.test.ts` |
| **4. Testing** | `tests/agents.test.ts`, `tests/api.test.ts`, `tests/e2e.spec.ts`, `scripts/gemini-smoke.ts` | `npm run test:coverage` + `npm run test:e2e` |
| **5. Accessibility** | `src/styles/app.css`, `src/App.tsx`, `src/components/DetectiveWall.tsx`, `src/components/RecoveryRadar.tsx` | `@axe-core/playwright` WCAG 2.2 AA scan & responsive overflow checks in `tests/e2e.spec.ts` |
| **6. Problem Statement Alignment** | `server/workflow.ts`, `src/views/*.tsx`, `src/components/*.tsx` | Full 90-second E2E flow from intake → match → verification → handover → `CASE CLOSED` |
| **7. Google Services Integration** | `server/agents/gemini.ts`, `server/store.ts`, `server/app.ts`, `Dockerfile` | Gemini mock & timeout tests in `tests/agents.test.ts`, `scripts/gemini-smoke.ts` |

---

## 6. Local Setup & Commands

```bash
npm install
cp .env.example .env
npm run check          # TypeScript strict mode verification
npm run build          # Build Vite client + esbuild server bundle
npm start              # Serve app + API on http://0.0.0.0:8080
```

Run tests:

```bash
npm run test           # Vitest unit + Supertest integration tests
npm run test:coverage  # Vitest with v8 coverage report
npm run test:e2e       # Playwright E2E + Axe-core WCAG 2.2 AA audit
```

Optional live Gemini smoke test (requires `GEMINI_API_KEY`):

```bash
npm run smoke:gemini
```

---

## 7. Demo Usage (~90 Seconds)

1. Open `/` and click **Experience the AI Detective**.
2. Inspect the 95/100 match vs. the 0-pt decoy on the **Live Detective Wall**, including **Item DNA** and **Recovery Radar**.
3. Click **Start Ownership Verification**, expand the synthetic owner's memory card if desired, and submit answers.
4. Click **Switch Demo Role to finder**, inspect protected evidence, and click **Approve Ownership Claim**.
5. Switch back to **owner**, click **Arrange Handover & Mint 8-Digit Code**, copy the 8-digit code.
6. Switch to **finder**, enter the 8-digit code, and confirm **CASE CLOSED** with printable/downloadable sanitized receipt.

---

## 8. Known Limitations

- In environments without `GEMINI_API_KEY`, `GOOGLE_CLOUD_PROJECT`, or `GOOGLE_MAPS_API_KEY`, RECLAIM AI uses its clearly labeled local/synthetic adapters rather than live GCP APIs.
- Cloud Run deployment requires an authenticated `gcloud` CLI session and GCP billing-enabled project.

## 9. Quality Gates

`npm run check` (tsc), `npm run lint` (typescript-eslint, 0 errors), `npm run test:coverage` (Vitest), `npm run build`, all run in GitHub Actions (`.github/workflows/ci.yml`). Public report cards link the ~500 m bucketed zone to Google Maps via key-free deep links (`src/lib/google.ts`), so exact private coordinates are never exposed.
