# RECLAIM AI — Testing Strategy

## Test Suites

1. **Unit Tests (`tests/agents.test.ts` via Vitest)**:
   - Haversine distance calculations (zero, degree, antimeridian wrap, invalid coordinates).
   - Temporal plausibility scoring, reversed timestamps contradiction, and missing dates.
   - Configurable match weights (`35/25/15/15/10`), missing evidence remaining 0 without score inflation, and contradiction penalties.
   - Heuristic match thresholds (`85–100`, `65–84`, `<65`).
   - Candidate filtering (`eligibleCandidate` rejecting self, same-type, closed, category mismatch).
   - Strict Zod validation of Gemini Vision outputs, bounded 3-call semantic cap, timeout abort degradation, invalid JSON degradation, SSRF URL rejection, and non-leaking verification questions/assessment.

2. **Integration & Security Tests (`tests/api.test.ts` via Vitest + Supertest)**:
   - `/healthz` readiness probe.
   - Full isolated demo flow: session creation, 3-item seed, claim creation, owner questioning, cross-session isolation (`404`), role switching, finder protected evidence inspection, manual approval, handover code minting (`^\d{8}$`), wrong code rejection (`400`), valid code recovery (`200`), and replay rejection (`409`).
   - Non-demo user isolation, forbidden role switching (`403`), cross-origin `POST` rejection (`403`), malformed image upload rejection (`400`), `Idempotency-Key` deduplication and conflict (`409`), and zero leakage of `privateEvidence` or raw coordinates.
   - Expired recovery code rejection (`410`) and notification deduplication.

3. **End-to-End & Accessibility Tests (`tests/e2e.spec.ts` via Playwright + `@axe-core/playwright`)**:
   - Landing page WCAG 2.2 AA Axe scan (0 violations).
   - Zero horizontal overflow across `1440×900`, `1024×768`, `390×844`, and `320×640`.
   - Complete interactive demo flow in headless Chrome from Landing → Detective Wall (Evidence Threads, Item DNA, Recovery Radar) → Ownership Verification → Finder Review → Handover Code → Reunited Case Closed receipt → My Cases → Explore.

4. **Optional Live Gemini Smoke Test (`scripts/gemini-smoke.ts`)**:
   - Verifies live `@google/genai` multimodal vision and semantic comparison when `GEMINI_API_KEY` is provided (`npm run smoke:gemini`).

## Commands

```bash
npm run check          # TypeScript strict check
npm run build          # Vite client + esbuild server build
npm run test           # Vitest unit + Supertest integration suite
npm run test:coverage  # Vitest with v8 coverage report
npm run test:e2e       # Playwright E2E + Axe-core accessibility suite
```
