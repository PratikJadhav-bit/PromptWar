import { describe, expect, it } from 'vitest';
import { visionOutputSchema } from '../shared/schemas.js';
import type { InternalReport, ItemDNA } from '../shared/types.js';
import {
  classifyMatchScore,
  eligibleCandidate,
  haversineKm,
  scorePair,
  temporalAnalysis,
} from '../server/agents/context.js';
import { createGeminiAdapter } from '../server/agents/gemini.js';
import { investigateReport } from '../server/agents/orchestrator.js';
import {
  assessVerificationAttempt,
  generateQuestionsForClaim,
} from '../server/agents/verification.js';

const sampleDna: ItemDNA = {
  category: 'Backpack & Bags',
  brand: 'Fjallraven',
  colors: ['navy'],
  material: 'canvas',
  shape: 'rectangular',
  markings: ['stripe'],
  damage: [],
  accessories: ['outer pocket'],
  descriptionAttributes: ['canvas', 'navy'],
  uncertain: [],
};

const lostReport: InternalReport = {
  id: 'lost-1',
  caseNumber: 'LST-0001',
  ownerId: 'owner-1',
  type: 'lost',
  name: 'Navy canvas backpack',
  category: 'Backpack & Bags',
  description: 'Navy canvas backpack with tan stripe and outer pocket',
  color: 'navy',
  brand: 'Fjallraven',
  location: 'Central Library',
  date: '2026-12-01T10:00:00Z',
  image: '',
  lat: 12.9714,
  lng: 77.5944,
  attributes: sampleDna,
  attributeSource: 'synthetic',
  status: 'open',
  workflowStage: 'report_created',
  createdAt: '2026-12-01T10:05:00Z',
};

const foundReport: InternalReport = {
  ...lostReport,
  id: 'found-1',
  caseNumber: 'FND-0001',
  ownerId: 'finder-1',
  type: 'found',
  date: '2026-12-01T13:00:00Z',
};

describe('Context & Scoring Agents', () => {
  it('computes accurate Haversine distances including antimeridian and rejects invalid coordinates', () => {
    expect(haversineKm(0, 0, 0, 0)).toBe(0);
    expect(Math.abs((haversineKm(0, 0, 0, 1) ?? 0) - 111.195)).toBeLessThan(0.02);
    expect(Math.abs((haversineKm(0, 179.5, 0, -179.5) ?? 0) - 111.195)).toBeLessThan(0.02);
    expect(haversineKm(null, 0, 0, 0)).toBeNull();
    expect(haversineKm(95, 50, 10, 50)).toBeNull();
  });

  it('evaluates temporal plausibility, reversed timestamps, and missing dates', () => {
    expect(temporalAnalysis(lostReport, foundReport).value).toBe(1);
    const reversed = temporalAnalysis(foundReport, lostReport);
    expect(reversed.value).toBe(0);
    expect(reversed.conflict).toBeTruthy();
    expect(temporalAnalysis({ date: '' }, foundReport).value).toBeNull();
    expect(temporalAnalysis(lostReport, { date: '2026-12-25T10:00:00Z' }).value).toBeLessThan(1);
  });

  it('produces 100/100 score and 100% coverage for identical symmetric evidence', () => {
    const m = scorePair(lostReport, foundReport);
    expect(m.score).toBe(100);
    expect(m.coverage).toBe(100);
    expect(m.label).toBe('Strong potential match');
    expect(scorePair(foundReport, lostReport).evidence).toEqual(m.evidence);
  });

  it('keeps missing signals at zero without renormalizing coverage', () => {
    const minimalLost: InternalReport = {
      ...lostReport,
      name: '',
      description: '',
      brand: '',
      color: '',
      date: '',
      lat: undefined,
      lng: undefined,
      attributes: null,
      attributeSource: 'none',
    };
    const minimalFound: InternalReport = {
      ...foundReport,
      name: '',
      description: '',
      brand: '',
      color: '',
      date: '',
      lat: undefined,
      lng: undefined,
      attributes: null,
      attributeSource: 'none',
    };
    const m = scorePair(minimalLost, minimalFound);
    expect(m.score).toBe(15);
    expect(m.coverage).toBe(15);
    expect(m.missing).toHaveLength(4);
    expect(() => scorePair(lostReport, foundReport, { weights: { visual: 100, description: 0, location: 0, time: 0, attributes: 0 } })).not.toThrow();
    expect(() => scorePair(lostReport, foundReport, { weights: { visual: 90, description: 0, location: 0, time: 0, attributes: 0 } })).toThrow();
  });

  it('applies contradiction penalties for brand/color/time/distance conflicts', () => {
    const conflicting: InternalReport = {
      ...foundReport,
      brand: 'OtherBrand',
      color: 'crimson',
      date: '2026-11-01T10:00:00Z',
      lat: 13.5,
      lng: 78.2,
    };
    const m = scorePair(lostReport, conflicting);
    expect(m.contradictions.length).toBeGreaterThanOrEqual(3);
    expect(m.score).toBeLessThan(65);
  });

  it('enforces exact heuristic match label thresholds', () => {
    expect([0, 64, 65, 84, 85, 100].map(classifyMatchScore)).toEqual([
      'Low-priority candidate',
      'Low-priority candidate',
      'Possible match',
      'Possible match',
      'Strong potential match',
      'Strong potential match',
    ]);
  });

  it('filters out self, same-type, closed, and incompatible-category candidates', () => {
    expect(eligibleCandidate(lostReport, foundReport)).toBe(true);
    expect(eligibleCandidate(lostReport, { ...foundReport, id: lostReport.id })).toBe(false);
    expect(eligibleCandidate(lostReport, { ...foundReport, type: 'lost' })).toBe(false);
    expect(eligibleCandidate(lostReport, { ...foundReport, ownerId: lostReport.ownerId })).toBe(false);
    expect(eligibleCandidate(lostReport, { ...foundReport, status: 'recovered' })).toBe(false);
    expect(eligibleCandidate(lostReport, { ...foundReport, category: 'Bottle' })).toBe(false);
  });
});

describe('Gemini, Orchestrator & Verification Agents', () => {
  it('validates vision output strictly via Zod', () => {
    expect(visionOutputSchema.safeParse({
      category: 'Wallet',
      brand: '',
      colors: ['black'],
      shape: 'rectangular',
      material: 'leather',
      markings: [],
      damage: [],
      accessories: [],
      uncertain: [],
    }).success).toBe(true);

    expect(
      visionOutputSchema.safeParse({
        category: 'Wallet',
        brand: '',
        colors: 'black',
        shape: 'rectangular',
        material: 'leather',
        markings: [],
        damage: [],
        accessories: [],
        uncertain: [],
      }).success
    ).toBe(false);
  });

  it('screens candidates before bounded Gemini calls and reuses cached Item DNA', async () => {
    let visionCalls = 0;
    let compareCalls = 0;
    const pool: InternalReport[] = Array.from({ length: 40 }, (_, i) => ({
      ...foundReport,
      id: `found-${i}`,
      caseNumber: `FND-${i}`,
    }));

    const run = await investigateReport(
      lostReport,
      [...pool, { ...foundReport, id: 'same-type', type: 'lost' }],
      {
        adapter: {
          model: 'test-model',
          async vision() {
            visionCalls += 1;
            return sampleDna;
          },
          async compare() {
            compareCalls += 1;
            return { similarity: 0.92, rationale: 'Matching canvas backpack details.' };
          },
          async generateVerificationQuestions() {
            return [];
          },
          async assessClaimAnswers() {
            return { recommendation: 'ambiguous', confidenceNote: 'Manual check', matchedClues: [], gaps: [] };
          },
        },
      }
    );

    expect(visionCalls).toBe(0);
    expect(compareCalls).toBe(3);
    expect(run.matches).toHaveLength(25);
    expect(run.events.every((e) => e.agent && e.message && e.at)).toBe(true);
  });

  it('never invokes live AI in synthetic demo mode', async () => {
    const run = await investigateReport(lostReport, [foundReport], {
      demo: true,
      adapter: {
        model: 'test-model',
        async vision() {
          throw new Error('Must not call vision in demo');
        },
        async compare() {
          throw new Error('Must not call compare in demo');
        },
        async generateVerificationQuestions() {
          return [];
        },
        async assessClaimAnswers() {
          throw new Error('Must not call assess in demo');
        },
      },
    });
    expect(run.mode).toBe('synthetic');
  });

  it('degrades gracefully on invalid Gemini output and request timeout', async () => {
    const badAdapter = createGeminiAdapter({
      model: 'test-model',
      client: {
        models: {
          generateContent: async () => ({ text: '{"category": 123}' }),
        },
      },
    });
    const badRun = await investigateReport(
      { ...lostReport, image: 'data:image/png;base64,AA==', attributes: null, attributeSource: 'none' },
      [foundReport],
      { adapter: badAdapter }
    );
    expect(badRun.mode).toBe('degraded');
    expect(badRun.attributeSource).toBe('heuristic');

    let aborted = false;
    const timeoutAdapter = createGeminiAdapter({
      model: 'test-model',
      timeoutMs: 25,
      client: {
        models: {
          generateContent: ({ config }) => {
            const sig = config.abortSignal as AbortSignal;
            sig.addEventListener('abort', () => {
              aborted = true;
            });
            return new Promise(() => {});
          },
        },
      },
    });
    const timeoutRun = await investigateReport(
      { ...lostReport, image: 'data:image/jpeg;base64,AA==', attributes: null, attributeSource: 'none' },
      [foundReport],
      { adapter: timeoutAdapter }
    );
    expect(aborted).toBe(true);
    expect(timeoutRun.mode).toBe('degraded');
  });

  it('never sends privateEvidence to Gemini compare and rejects remote image URLs', async () => {
    let sentPayload = '';
    const adapter = createGeminiAdapter({
      model: 'test-model',
      client: {
        models: {
          generateContent: async (params) => {
            sentPayload = JSON.stringify(params);
            return { text: '{"similarity":0.87,"rationale":"Matches well."}' };
          },
        },
      },
    });
    expect(adapter).not.toBeNull();
    const res = await adapter!.compare(
      { ...lostReport, privateEvidence: 'TOP_SECRET_SERIAL_999' } as unknown as InternalReport,
      foundReport
    );
    expect(res.similarity).toBe(0.87);
    expect(sentPayload).not.toContain('TOP_SECRET_SERIAL_999');
    await expect(adapter!.vision('https://evil.invalid/ssrf.png')).rejects.toThrow();
  });

  it('generates non-leaking verification questions and deterministic assessment fallback', async () => {
    const questions = await generateQuestionsForClaim(
      'Backpack & Bags',
      'Navy canvas backpack',
      'crescent moon pin | green zipper thread',
      { demo: true }
    );
    expect(questions.length).toBeGreaterThanOrEqual(2);
    expect(questions.some((q) => q.prompt.toLowerCase().includes('crescent'))).toBe(false);

    const hitAssessment = await assessVerificationAttempt(
      questions,
      'crescent moon pin | green zipper thread',
      ['crescent moon pin inside pocket', 'green zipper stitching'],
      { demo: true }
    );
    expect(hitAssessment.deterministicHits).toContain('crescent');
    expect(hitAssessment.aiAssessment?.recommendation).toBe('likely_match');
  });
});
