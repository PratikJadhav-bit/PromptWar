# RECLAIM AI — Architecture

## Single-Service Architecture

RECLAIM AI uses a single-service Node.js + Express backend (`server/app.ts`, `server/index.ts`) that serves:
1. Versioned REST API endpoints under `/api/v1/*` and health probe `/healthz`.
2. Production static frontend assets and SPA routing from `dist/client` (built via Vite + React 19 + TypeScript strict mode + Tailwind CSS v4).

## Directory Structure

- `shared/types.ts` & `shared/schemas.ts`: Shared TypeScript contracts and Zod schemas used by client and server.
- `server/app.ts`: Express server, security headers/CSP, rate limiting, CSRF origin validation, signed session cookies, and REST endpoints.
- `server/store.ts`: `WorkspaceRepository` interface with `LocalStore` (atomic file-backed JSON with per-space async lock), `MemoryStore` (isolated in-memory store for tests), `FirestoreStore` (versioned Cloud Firestore optimistic transactions), and optional `uploadPrivateMediaToGcs`.
- `server/security.ts`: HMAC-SHA256 session cookies, timing-safe recovery code verification, `RateLimiter`, Sharp image signature & pixel validation with EXIF stripping, and log redaction.
- `server/agents/context.ts`: Haversine proximity, temporal plausibility, candidate screening (`eligibleCandidate`), heuristic Item DNA derivation, and weighted explainable scoring (`scorePair`).
- `server/agents/gemini.ts`: `@google/genai` adapter for multimodal Vision Item DNA extraction, bounded semantic description comparison, protected question generation, and advisory claim answer assessment.
- `server/agents/verification.ts`: Verification Agent combining deterministic clue checks and Gemini-assisted semantic assessment without auto-approving ownership.
- `server/agents/orchestrator.ts`: Multi-agent investigation pipeline coordinating Vision → Context → Matching → Notification.
- `server/workflow.ts`: End-to-end stateful workflow (`addReport`, `openClaim`, `advanceClaim`, `buildWorkspaceState`, `seedDemoWorkspace`).
- `src/`: React UI featuring the Editorial Hero, 6-scene Scroll Storytelling, Live Detective Wall, Item DNA fingerprint card, Recovery Radar, Case Files Dashboard, Report Intake, Explore, Verification & Recovery Center, Notifications, and Settings.

## Autonomous Agentic Workflow

`Report Created` → `Vision Agent (Item DNA)` → `Context Agent (Candidate Screening, Haversine & Timeline)` → `Matching Agent (Weighted Scoring + Bounded Gemini Semantic Check)` → `Notification Agent (Deduplicated Alerts)` → `Verification Agent (2–4 Protected Questions + Assessment)` → `Finder Manual Approval` → `Recovery Agent (Expiring Single-Use 8-Digit Code)` → `Case Resolved (Reunited Receipt)`.
