import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../server/app.js';
import { MemoryStore } from '../server/store.js';
import { advanceClaim, pushNotification } from '../server/workflow.js';
import type { WorkspaceData } from '../server/store.js';

function makeTestApp() {
  const repo = new MemoryStore();
  const app = createApp({
    production: false,
    repo,
    secret: 'test-secret-minimum-32-characters-long',
  });
  return { app, repo };
}

describe('RECLAIM AI REST API Integration & Security', () => {
  it('serves /healthz', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('completes the full isolated demo workflow from evidence to single-use code recovery', async () => {
    const { app } = makeTestApp();
    const ownerAgent = request.agent(app);
    const outsiderAgent = request.agent(app);

    // Unauthenticated state rejected
    expect((await ownerAgent.get('/api/v1/state')).status).toBe(401);

    // Start isolated demo
    const demoRes = await ownerAgent.post('/api/v1/session').send({ demo: true });
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.reports).toHaveLength(3);
    expect(demoRes.body.matches).toHaveLength(2);
    expect(demoRes.body.notifications.length).toBeGreaterThan(0);

    const bestMatch = demoRes.body.matches.find((m: { score: number }) => m.score >= 65);
    expect(bestMatch).toBeTruthy();

    // Owner opens verification claim
    const claimRes = await ownerAgent.post('/api/v1/claims').send({ matchId: bestMatch.id });
    expect(claimRes.status).toBe(200);
    const claim = claimRes.body.claims[0];
    expect(claim.status).toBe('questioning');

    // Owner cannot self-approve
    expect((await ownerAgent.post(`/api/v1/claims/${claim.id}/approve`).send({})).status).toBe(403);

    // Owner submits verification answers; privateEvidence is never leaked
    const ansRes = await ownerAgent
      .post(`/api/v1/claims/${claim.id}/answers`)
      .send({ answers: claim.questions.map(() => 'crescent moon pin green zipper') });
    expect(ansRes.status).toBe(200);
    expect(ansRes.body.claims[0].status).toBe('pending');
    expect(ansRes.body.claims[0].privateEvidence).toBeUndefined();

    // Isolated outsider session cannot access or approve another demo's claim
    await outsiderAgent.post('/api/v1/session').send({ demo: true });
    expect((await outsiderAgent.post(`/api/v1/claims/${claim.id}/approve`).send({})).status).toBe(404);

    // Switch to finder role and inspect protected evidence + approve
    const finderRes = await ownerAgent.post('/api/v1/role').send({ role: 'finder' });
    expect(finderRes.status).toBe(200);
    expect(finderRes.body.claims[0].privateEvidence).toContain('crescent moon');

    const approveRes = await ownerAgent.post(`/api/v1/claims/${claim.id}/approve`).send({});
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.claims[0].status).toBe('approved');

    // Switch back to owner to arrange handover and mint 8-digit code
    await ownerAgent.post('/api/v1/role').send({ role: 'owner' });
    const handoverRes = await ownerAgent
      .post(`/api/v1/claims/${claim.id}/handover`)
      .send({ place: 'Main Library Security Desk' });
    expect(handoverRes.status).toBe(200);
    expect(handoverRes.body.code).toMatch(/^\d{8}$/);

    // Owner cannot redeem their own code
    expect(
      (await ownerAgent.post(`/api/v1/claims/${claim.id}/recover`).send({ code: handoverRes.body.code }))
        .status
    ).toBe(403);

    // Finder enters wrong code -> 400; valid code -> 200 recovered; replay -> 409
    await ownerAgent.post('/api/v1/role').send({ role: 'finder' });
    expect(
      (await ownerAgent.post(`/api/v1/claims/${claim.id}/recover`).send({ code: '00000000' })).status
    ).toBe(400);

    const doneRes = await ownerAgent
      .post(`/api/v1/claims/${claim.id}/recover`)
      .send({ code: handoverRes.body.code });
    expect(doneRes.status).toBe(200);
    expect(doneRes.body.claims[0].status).toBe('recovered');
    expect(doneRes.body.recoveries).toHaveLength(1);
    expect(doneRes.body.reports.filter((r: { status: string }) => r.status === 'recovered')).toHaveLength(2);

    // Replay blocked
    expect(
      (await ownerAgent.post(`/api/v1/claims/${claim.id}/recover`).send({ code: handoverRes.body.code }))
        .status
    ).toBe(409);

    // Sign out clears session
    expect((await ownerAgent.post('/api/v1/logout').send({})).status).toBe(200);
    expect((await ownerAgent.get('/api/v1/state')).status).toBe(401);
  });

  it('prevents private evidence leakage, blocks invalid uploads/origins, and enforces idempotency', async () => {
    const { app } = makeTestApp();
    const owner = request.agent(app);
    const finder = request.agent(app);

    await owner.post('/api/v1/session').send({ demo: false });
    await finder.post('/api/v1/session').send({ demo: false });

    const validReport = {
      type: 'lost',
      name: 'Yellow commuter umbrella',
      category: 'Other',
      date: '2026-12-07T10:00:00Z',
      description: 'Bright yellow folding umbrella with curved oak handle',
      location: 'Campus Cafe Lobby',
      lat: 12.971234,
      lng: 77.594123,
      privateEvidence: 'SECRET_ENGRAVING_PJ_2026',
      color: 'yellow',
    };

    // Validation & malformed image rejection
    expect((await owner.post('/api/v1/reports').send({})).status).toBe(400);
    expect(
      (
        await owner
          .post('/api/v1/reports')
          .send({ ...validReport, image: 'data:image/png;base64,Zm9v' })
      ).status
    ).toBe(400);

    // Role switch forbidden outside demo
    expect((await owner.post('/api/v1/role').send({ role: 'finder' })).status).toBe(403);

    // Cross-origin POST blocked
    expect(
      (
        await owner
          .post('/api/v1/reports')
          .set('Origin', 'https://attacker.invalid')
          .send(validReport)
      ).status
    ).toBe(403);

    // Idempotency key deduplicates identical submission and rejects payload mismatch
    const first = await owner
      .post('/api/v1/reports')
      .set('Idempotency-Key', 'rep-1')
      .send(validReport);
    expect(first.status).toBe(200);
    expect(first.body.reports).toHaveLength(1);

    const replay = await owner
      .post('/api/v1/reports')
      .set('Idempotency-Key', 'rep-1')
      .send(validReport);
    expect(replay.status).toBe(200);
    expect(replay.body.reports).toHaveLength(1);

    const conflict = await owner
      .post('/api/v1/reports')
      .set('Idempotency-Key', 'rep-1')
      .send({ ...validReport, name: 'Different name' });
    expect(conflict.status).toBe(409);

    // Finder submits matching found item; private evidence & exact coordinates stay hidden
    const foundRes = await finder
      .post('/api/v1/reports')
      .send({ ...validReport, type: 'found', privateEvidence: 'FINDER_ONLY_MARK' });
    expect(foundRes.status).toBe(200);
    expect(foundRes.body.reports).toHaveLength(2);
    expect(foundRes.body.matches).toHaveLength(1);

    const serialized = JSON.stringify(foundRes.body);
    expect(serialized).not.toContain('SECRET_ENGRAVING_PJ_2026');
    expect(serialized).not.toContain('FINDER_ONLY_MARK');
    expect(serialized).not.toContain('12.971234');

    // Finder cannot open an ownership claim on behalf of the owner
    expect(
      (await finder.post('/api/v1/claims').send({ matchId: foundRes.body.matches[0].id })).status
    ).toBe(403);
  });

  it('rejects expired recovery codes and deduplicates notifications', async () => {
    const data: WorkspaceData = {
      users: {},
      reports: {
        l: {
          id: 'l',
          caseNumber: 'LST-1',
          ownerId: 'a',
          type: 'lost',
          name: 'Watch',
          category: 'Other',
          description: 'Silver watch',
          color: 'silver',
          brand: '',
          location: 'Hall',
          date: '2026-12-01T10:00:00Z',
          image: '',
          attributes: null,
          attributeSource: 'none',
          status: 'open',
          workflowStage: 'secure_handover',
          createdAt: '2026-12-01T10:00:00Z',
        },
        f: {
          id: 'f',
          caseNumber: 'FND-1',
          ownerId: 'b',
          type: 'found',
          name: 'Watch',
          category: 'Other',
          description: 'Silver watch',
          color: 'silver',
          brand: '',
          location: 'Hall',
          date: '2026-12-01T11:00:00Z',
          image: '',
          attributes: null,
          attributeSource: 'none',
          status: 'open',
          workflowStage: 'secure_handover',
          createdAt: '2026-12-01T11:00:00Z',
        },
      },
      privateEvidence: {},
      matches: {
        m: {
          id: 'm',
          lostId: 'l',
          foundId: 'f',
          score: 90,
          coverage: 60,
          label: 'Strong potential match',
          evidence: [],
          contradictions: [],
          missing: [],
          distanceKm: null,
          timeDeltaHours: 1,
          mode: 'local',
          createdAt: '2026-12-01T11:00:00Z',
        },
      },
      claims: {
        c: {
          id: 'c',
          matchId: 'm',
          owner: 'a',
          finder: 'b',
          status: 'handover',
          questions: [],
          attempts: 1,
          attemptHistory: [],
          codeExpiresAt: new Date(0).toISOString(),
          codeAttempts: 0,
          createdAt: '2026-12-01T11:00:00Z',
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
        },
      },
      recoveries: {},
      notifications: {},
      events: {},
      requests: {},
    };

    await expect(advanceClaim(data, 'b', 'c', 'recover', { code: '12345678' }, true)).rejects.toThrow(
      /expired/i
    );

    pushNotification(data, 'a', 'match:m', 'match', 'Match', 'First alert');
    pushNotification(data, 'a', 'match:m', 'match', 'Match', 'Duplicate ignored');
    pushNotification(data, 'b', 'match:m', 'match', 'Match', 'Second user alert');
    expect(Object.keys(data.notifications)).toHaveLength(2);
  });
});
