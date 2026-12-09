import {
  createReportSchema,
  handoverSchema,
  openClaimSchema,
  recoverSchema,
  submitAnswersSchema,
} from '../shared/schemas.js';
import type {
  AgentEvent,
  ClaimRecord,
  DemoRole,
  IntegrationStatus,
  InternalReport,
  ItemDNA,
  NotificationRecord,
  PublicClaim,
  PublicReport,
  WorkspaceState,
} from '../shared/types.js';
import { investigateReport } from './agents/orchestrator.js';
import { createGeminiAdapter } from './agents/gemini.js';
import { assessVerificationAttempt, generateQuestionsForClaim } from './agents/verification.js';
import {
  assertCondition,
  digest,
  generateRecoveryCode,
  sanitizeImageUpload,
  uid,
  verifyRecoveryCode,
} from './security.js';
import { uploadPrivateMediaToGcs, type WorkspaceData } from './store.js';

const nowIso = () => new Date().toISOString();

function makeCaseNumber(prefix: 'LST' | 'FND', id: string): string {
  return `${prefix}-${id.slice(-4).toUpperCase()}`;
}

function roundToGrid(coord: number): number {
  return Math.round(coord * 200) / 200; // ~550m grid bucket to protect exact private coordinates
}

export function emitEvent(
  data: WorkspaceData,
  reportId: string,
  agent: AgentEvent['agent'],
  message: string,
  status: AgentEvent['status'] = 'completed'
): void {
  const id = uid();
  data.events[id] = {
    id,
    reportId,
    agent,
    message,
    status,
    createdAt: nowIso(),
  };
}

export function pushNotification(
  data: WorkspaceData,
  userId: string,
  dedupKey: string,
  kind: NotificationRecord['kind'],
  title: string,
  message: string,
  linkRoute?: string
): void {
  const id = digest(`${userId}:${dedupKey}`);
  const user = data.users[userId];
  if (user && user.notifications === false) return;
  if (!data.notifications[id]) {
    data.notifications[id] = {
      id,
      userId,
      kind,
      title,
      message,
      read: false,
      linkRoute,
      createdAt: nowIso(),
    };
  }
}

export function getIntegrationStatus(storeKind: 'local' | 'firestore' | 'memory'): IntegrationStatus {
  const geminiKey = Boolean(process.env.GEMINI_API_KEY);
  const geminiModel = geminiKey ? process.env.GEMINI_MODEL || 'gemini-2.5-flash' : null;
  const firebaseAuthConfigured = Boolean(
    process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT
  );
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY || null;
  return {
    store: storeKind === 'firestore' ? 'firestore' : 'local',
    geminiConfigured: geminiKey,
    geminiModel,
    firebaseAuthConfigured,
    googleMapsConfigured: Boolean(googleMapsApiKey),
    googleMapsApiKey,
    gcsConfigured: Boolean(process.env.GCS_BUCKET || process.env.FIREBASE_STORAGE_BUCKET),
  };
}

export async function addReport(
  data: WorkspaceData,
  userId: string,
  rawInput: unknown,
  demo: boolean,
  fixture: Partial<InternalReport> = {}
): Promise<InternalReport> {
  const userReportCount = Object.values(data.reports).filter((r) => r.ownerId === userId).length;
  assertCondition(userReportCount < 60, 429, 'Report quota reached for this workspace.');

  const parsed = createReportSchema.parse(rawInput);
  const { privateEvidence, handover, image: rawImage, ...publicFields } = parsed;

  const sanitized = await sanitizeImageUpload(rawImage);
  const id = uid();
  const caseNumber = makeCaseNumber(publicFields.type === 'lost' ? 'LST' : 'FND', id);

  if (sanitized.image && sanitized.meta && !demo) {
    try {
      const storageKey = await uploadPrivateMediaToGcs(id, sanitized.image);
      if (storageKey) sanitized.meta.storageKey = storageKey;
    } catch {
      // Optional GCS upload should not break report creation
    }
  }

  const report: InternalReport = {
    ...publicFields,
    id,
    caseNumber,
    ownerId: userId,
    image: sanitized.image || fixture.image || '',
    imageMeta: sanitized.meta,
    attributes: fixture.attributes ?? null,
    attributeSource: fixture.attributeSource ?? 'none',
    status: 'open',
    workflowStage: 'report_created',
    createdAt: nowIso(),
    ...fixture,
  };

  data.reports[id] = report;
  data.privateEvidence[id] = {
    reportId: id,
    value: privateEvidence,
    handover,
  };

  emitEvent(data, id, 'Intake', `Case ${caseNumber} opened and protected evidence isolated.`);

  const candidates = Object.values(data.reports).filter(
    (other) => other.type !== report.type && other.ownerId !== userId && other.status === 'open'
  );

  const investigation = await investigateReport(report, candidates, { demo });
  if (investigation.attributes) {
    report.attributes = investigation.attributes;
    report.attributeSource = investigation.attributeSource;
    report.workflowStage = 'evidence_extracted';
  }
  if (candidates.length > 0) {
    report.workflowStage = 'candidates_identified';
  }
  for (const evt of investigation.events) {
    emitEvent(data, id, evt.agent, evt.message, evt.status);
  }

  let highConfidenceMatchFound = false;
  for (const m of investigation.matches) {
    const other = data.reports[m.candidateId];
    if (!other) continue;
    const lost = report.type === 'lost' ? report : other;
    const found = report.type === 'found' ? report : other;
    const matchId = digest(`${lost.id}:${found.id}`);

    data.matches[matchId] = {
      ...m,
      id: matchId,
      lostId: lost.id,
      foundId: found.id,
      createdAt: nowIso(),
    };

    if (m.score >= 65) {
      highConfidenceMatchFound = true;
      for (const participant of [lost.ownerId, found.ownerId]) {
        pushNotification(
          data,
          participant,
          `match:${matchId}`,
          'match',
          `${m.score}% potential match detected`,
          `${lost.name} (${lost.caseNumber}) matched ${found.name} (${found.caseNumber}) — ${m.label}.`,
          'detective'
        );
      }
      emitEvent(
        data,
        id,
        'Notification',
        `Dispatched match alerts for ${lost.caseNumber} ↔ ${found.caseNumber} (${m.score}%).`
      );
    }
  }

  if (investigation.matches.length > 0) {
    report.workflowStage = highConfidenceMatchFound ? 'notifications_sent' : 'matches_ranked';
  }

  return report;
}

export async function openClaim(
  data: WorkspaceData,
  who: string,
  body: unknown,
  demo: boolean
): Promise<void> {
  const { matchId } = openClaimSchema.parse(body);
  const match = data.matches[matchId];
  assertCondition(match, 404, 'Match record not found.');

  const lost = data.reports[match.lostId];
  const found = data.reports[match.foundId];
  assertCondition(lost && found, 404, 'Referenced case files are missing.');
  assertCondition(lost.ownerId === who, 403, 'Only the owner who reported the lost item can open a claim.');
  assertCondition(lost.status === 'open' && found.status === 'open', 409, 'One of the cases is already closed.');
  assertCondition(
    !Object.values(data.claims).some((c) => c.matchId === matchId),
    409,
    'An ownership verification claim already exists for this match.'
  );

  const finderEvidence = data.privateEvidence[found.id]?.value || '';
  const adapter = demo ? null : createGeminiAdapter();
  const questions = await generateQuestionsForClaim(
    found.category,
    found.description,
    finderEvidence,
    { demo, adapter }
  );

  const id = uid();
  data.claims[id] = {
    id,
    matchId,
    owner: who,
    finder: found.ownerId,
    status: 'questioning',
    questions,
    attempts: 0,
    attemptHistory: [],
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  };

  lost.workflowStage = 'ownership_verified';
  emitEvent(
    data,
    lost.id,
    'Verification',
    `Generated ${questions.length} protected ownership verification questions without exposing private clues.`
  );
  pushNotification(
    data,
    found.ownerId,
    `claim-open:${id}`,
    'claim',
    'Ownership claim initiated',
    `The claimant for ${lost.name} is answering verification questions.`,
    'recovery'
  );
}

export async function advanceClaim(
  data: WorkspaceData,
  who: string,
  claimId: string,
  action: 'answers' | 'approve' | 'reject' | 'handover' | 'recover',
  body: unknown,
  demo: boolean
): Promise<{ code?: string; failure?: [number, string] }> {
  const claim = data.claims[claimId];
  assertCondition(claim && (claim.owner === who || claim.finder === who), 404, 'Claim unavailable.');
  assertCondition(Date.parse(claim.expiresAt) > Date.now(), 410, 'This verification claim has expired.');

  const match = data.matches[claim.matchId];
  assertCondition(match, 404, 'Associated match not found.');
  const lost = data.reports[match.lostId];
  const found = data.reports[match.foundId];
  assertCondition(lost && found, 404, 'Associated reports missing.');

  const gate: Record<typeof action, [string, ClaimRecord['status']]> = {
    answers: [claim.owner, 'questioning'],
    approve: [claim.finder, 'pending'],
    reject: [claim.finder, 'pending'],
    handover: [claim.owner, 'approved'],
    recover: [claim.finder, 'handover'],
  };

  const [expectedActor, expectedStatus] = gate[action];
  assertCondition(who === expectedActor, 403, 'This step is authorized only for the other participant.');
  assertCondition(
    claim.status === expectedStatus && lost.status === 'open' && found.status === 'open',
    409,
    'This action is not valid at the current verification stage.'
  );

  let issuedCode: string | undefined;

  if (action === 'answers') {
    const { answers } = submitAnswersSchema.parse(body);
    assertCondition(answers.length === claim.questions.length, 400, 'Answer every verification question.');
    assertCondition(claim.attempts < 3, 429, 'Maximum verification attempts (3) reached.');

    const finderEvidence = data.privateEvidence[found.id]?.value || '';
    const adapter = demo ? null : createGeminiAdapter();
    const assessment = await assessVerificationAttempt(
      claim.questions,
      finderEvidence,
      answers,
      { demo, adapter }
    );

    claim.attempts += 1;
    claim.answers = answers;
    claim.attemptHistory.push({
      attemptNumber: claim.attempts,
      answers,
      deterministicHits: assessment.deterministicHits,
      aiAssessment: assessment.aiAssessment,
      submittedAt: nowIso(),
    });
    claim.status = 'pending';
    emitEvent(
      data,
      lost.id,
      'Verification',
      `Attempt #${claim.attempts} submitted (${assessment.aiAssessment?.recommendation ?? 'pending'}). Finder confirmation required.`
    );
  } else if (action === 'approve') {
    const conflict = Object.values(data.claims).some((other) => {
      if (other.id === claimId) return false;
      if (!['approved', 'handover'].includes(other.status)) return false;
      if (Date.parse(other.expiresAt) <= Date.now()) return false;
      const otherMatch = data.matches[other.matchId];
      if (!otherMatch) return false;
      return [match.lostId, match.foundId].some((rid) =>
        [otherMatch.lostId, otherMatch.foundId].includes(rid)
      );
    });
    assertCondition(!conflict, 409, 'Another claim on this item is already approved.');
    claim.status = 'approved';
    lost.workflowStage = 'finder_approval';
    found.workflowStage = 'finder_approval';
    emitEvent(data, lost.id, 'Verification', 'Finder manually verified ownership and approved claim.');
  } else if (action === 'reject') {
    claim.status = claim.attempts >= 3 ? 'rejected' : 'questioning';
    emitEvent(
      data,
      lost.id,
      'Verification',
      claim.status === 'rejected'
        ? 'Finder declined the claim after maximum attempts.'
        : 'Finder requested another verification attempt.'
    );
  } else if (action === 'handover') {
    const { place } = handoverSchema.parse(body);
    const codeBundle = generateRecoveryCode();
    issuedCode = codeBundle.code;
    claim.place = place;
    claim.salt = codeBundle.salt;
    claim.hash = codeBundle.hash;
    claim.codeAttempts = 0;
    claim.codeExpiresAt = codeBundle.expiresAt;
    claim.status = 'handover';
    lost.workflowStage = 'secure_handover';
    found.workflowStage = 'secure_handover';
    emitEvent(
      data,
      lost.id,
      'Recovery',
      `Single-use 8-digit handover code minted (expires in 30 minutes) for ${place}.`
    );
  } else if (action === 'recover') {
    const { code } = recoverSchema.parse(body);
    assertCondition((claim.codeAttempts ?? 0) < 5, 429, 'Maximum recovery code attempts reached.');
    assertCondition(
      claim.codeExpiresAt && Date.parse(claim.codeExpiresAt) > Date.now(),
      410,
      'Handover code expired. Arrange a fresh handover.'
    );
    claim.codeAttempts = (claim.codeAttempts ?? 0) + 1;
    if (!claim.hash || !claim.salt || !verifyRecoveryCode(code, claim.salt, claim.hash)) {
      return { failure: [400, 'Incorrect recovery code.'] };
    }

    const recoveredAt = nowIso();
    claim.status = 'recovered';
    claim.recoveredAt = recoveredAt;
    delete claim.hash;
    delete claim.salt;
    lost.status = 'recovered';
    found.status = 'recovered';
    lost.workflowStage = 'case_resolved';
    found.workflowStage = 'case_resolved';

    const elapsedMs = Date.parse(recoveredAt) - Date.parse(lost.createdAt);
    const recId = uid();
    data.recoveries[recId] = {
      id: recId,
      claimId: claim.id,
      matchId: match.id,
      lostReportId: lost.id,
      foundReportId: found.id,
      place: claim.place || 'Designated handover desk',
      recoveredAt,
      elapsedMinutes: Number.isFinite(elapsedMs) && elapsedMs >= 0 ? Math.round(elapsedMs / 60_000) : null,
    };

    emitEvent(data, lost.id, 'Recovery', 'Single-use code verified. Case closed and item reunited!');
  }

  const kind: NotificationRecord['kind'] =
    claim.status === 'recovered'
      ? 'recovery'
      : claim.status === 'handover'
        ? 'handover'
        : 'claim';

  for (const participant of [claim.finder, claim.owner]) {
    pushNotification(
      data,
      participant,
      `claim:${claimId}:${action}:${claim.attempts}:${claim.status}`,
      kind,
      `Case update: ${claim.status.toUpperCase()}`,
      `${lost.name} verification status moved to "${claim.status}".`,
      'recovery'
    );
  }

  return issuedCode ? { code: issuedCode } : {};
}

export function buildWorkspaceState(
  data: WorkspaceData,
  who: string,
  role: DemoRole,
  demo: boolean,
  storeKind: 'local' | 'firestore' | 'memory'
): WorkspaceState {
  const reportsList = Object.values(data.reports);
  const myReportIds = new Set(reportsList.filter((r) => r.ownerId === who).map((r) => r.id));

  const matches = Object.values(data.matches).filter(
    (m) => myReportIds.has(m.lostId) || myReportIds.has(m.foundId)
  );

  const publicReports: PublicReport[] = reportsList.map((r) => {
    const shareCoords = Boolean(r.lat !== undefined && r.lng !== undefined);
    return {
      id: r.id,
      caseNumber: r.caseNumber,
      ownerId: r.ownerId,
      type: r.type,
      name: r.name,
      category: r.category,
      description: r.description,
      color: r.color,
      brand: r.brand,
      location: r.location,
      date: r.date,
      image: r.image,
      imageMeta: r.imageMeta,
      approximateArea: {
        label: r.location,
        hasCoords: shareCoords,
        uncertaintyKm: shareCoords ? 0.5 : 2.0,
        gridLat: shareCoords && r.lat !== undefined ? roundToGrid(r.lat) : undefined,
        gridLng: shareCoords && r.lng !== undefined ? roundToGrid(r.lng) : undefined,
      },
      itemDna: r.attributes,
      attributeSource: r.attributeSource,
      status: r.status,
      workflowStage: r.workflowStage,
      createdAt: r.createdAt,
    };
  });

  const claims: PublicClaim[] = Object.values(data.claims)
    .filter((c) => c.owner === who || c.finder === who)
    .map((c) => {
      const match = data.matches[c.matchId];
      const foundId = match?.foundId;
      const attemptSummary = (c.attemptHistory || []).map((a) => ({
        attemptNumber: a.attemptNumber,
        deterministicHits: a.deterministicHits,
        aiAssessment: a.aiAssessment,
        submittedAt: a.submittedAt,
      }));
      const base: PublicClaim = {
        id: c.id,
        matchId: c.matchId,
        owner: c.owner,
        finder: c.finder,
        status: c.status,
        questions: c.questions,
        attempts: c.attempts,
        attemptSummary,
        place: c.place,
        codeExpiresAt: c.codeExpiresAt,
        recoveredAt: c.recoveredAt,
        createdAt: c.createdAt,
        expiresAt: c.expiresAt,
      };
      if (c.finder === who && c.answers?.length && foundId) {
        base.answers = c.answers;
        base.privateEvidence = data.privateEvidence[foundId]?.value;
        base.handoverPreference = data.privateEvidence[foundId]?.handover;
      }
      return base;
    });

  const claimIds = new Set(claims.map((c) => c.id));
  const recoveries = Object.values(data.recoveries).filter((rec) => claimIds.has(rec.claimId));

  const involvedReportIds = new Set([
    ...myReportIds,
    ...matches.flatMap((m) => [m.lostId, m.foundId]),
  ]);

  const userProfile = data.users[who];

  return {
    role,
    user: {
      id: who,
      name: userProfile?.name || (role === 'finder' ? 'Campus Finder' : 'Item Owner'),
      authProvider: userProfile?.authProvider || (demo ? 'demo' : 'local'),
    },
    settings: {
      name: userProfile?.name || (role === 'finder' ? 'Campus Finder' : 'Item Owner'),
      notifications: userProfile?.notifications ?? true,
      privacyShareCoords: userProfile?.privacyShareCoords ?? true,
    },
    demo,
    integrations: getIntegrationStatus(storeKind),
    reports: publicReports,
    matches,
    claims,
    recoveries,
    notifications: Object.values(data.notifications)
      .filter((n) => n.userId === who)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    events: Object.values(data.events)
      .filter((e) => involvedReportIds.has(e.reportId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    demoHints:
      demo && role === 'owner'
        ? ['crescent moon enamel pin on inner pocket', 'emerald green zipper pull stitching']
        : [],
  };
}

function makeSyntheticSvgDataUrl(svgBody: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgBody)}`;
}

export async function seedDemoWorkspace(data: WorkspaceData): Promise<void> {
  if (Object.keys(data.reports).length > 0) return;

  const baseAttributes: ItemDNA = {
    category: 'Backpack & Bags',
    brand: 'Fjallraven',
    colors: ['navy', 'ochre'],
    material: 'waxed canvas',
    shape: 'rectangular commuter pack',
    markings: ['striped front pocket', 'brass snap'],
    damage: ['light scuff on base corner'],
    accessories: ['outer bottle sleeve', 'top webbing handles'],
    descriptionAttributes: ['waxed canvas', 'navy', 'striped pocket', 'outer sleeve'],
    uncertain: ['Synthetic demo illustration — no live photograph uploaded.'],
  };

  const decoyAttributes: ItemDNA = {
    category: 'Backpack & Bags',
    brand: 'TrekLite',
    colors: ['cobalt blue', 'grey'],
    material: 'ripstop nylon',
    shape: 'tall alpine pack',
    markings: ['reflective trim strip'],
    damage: ['frayed sternum strap'],
    accessories: ['padded hip belt', 'trekking loop'],
    descriptionAttributes: ['ripstop nylon', 'cobalt blue', 'hiking frame'],
    uncertain: ['Synthetic demo illustration — no live photograph uploaded.'],
  };

  const backpackSvg = makeSyntheticSvgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#FFF8E7"/><rect x="68" y="34" width="104" height="106" rx="14" fill="#1947FF" stroke="#161616" stroke-width="4"/><path d="M96 34c0-18 48-18 48 0" fill="none" stroke="#161616" stroke-width="5"/><rect x="82" y="80" width="76" height="44" rx="6" fill="#FFD600" stroke="#161616" stroke-width="3"/><line x1="88" y1="96" x2="152" y2="96" stroke="#161616" stroke-width="3" stroke-dasharray="6 4"/><circle cx="120" cy="60" r="10" fill="#FFF8E7" stroke="#161616" stroke-width="3"/></svg>'
  );

  const decoySvg = makeSyntheticSvgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#FFF8E7"/><path d="M78 26h84l14 114H64z" fill="#3B82F6" stroke="#161616" stroke-width="4"/><rect x="88" y="48" width="64" height="22" fill="#FF5722" stroke="#161616" stroke-width="3"/><line x1="72" y1="104" x2="168" y2="104" stroke="#FFFFFF" stroke-width="4"/></svg>'
  );

  const now = Date.now();
  const lostTime = new Date(now - 5 * 3_600_000).toISOString();
  const foundTime = new Date(now - 3.5 * 3_600_000).toISOString();
  const decoyTime = new Date(now - 48 * 3_600_000).toISOString();

  await addReport(
    data,
    'finder',
    {
      type: 'found',
      name: 'Navy commuter backpack',
      category: 'Backpack & Bags',
      description:
        'Navy waxed canvas backpack found near the reading tables with striped front pocket, brass snap, and outer bottle sleeve.',
      color: 'navy',
      brand: 'Fjallraven',
      location: 'Main Campus Library (2nd Floor Reading Wing)',
      date: foundTime,
      lat: 12.9718,
      lng: 77.5948,
      privateEvidence: 'crescent moon enamel pin on inner pocket | emerald green zipper pull stitching',
      handover: 'Main Library Security Desk',
    },
    true,
    { attributes: baseAttributes, attributeSource: 'synthetic', image: backpackSvg }
  );

  await addReport(
    data,
    'finder',
    {
      type: 'found',
      name: 'Blue alpine hiking pack',
      category: 'Backpack & Bags',
      description:
        'Cobalt blue ripstop nylon alpine hiking backpack with padded hip belt and reflective strip.',
      color: 'cobalt blue',
      brand: 'TrekLite',
      location: 'East Sports Complex Locker Hall',
      date: decoyTime,
      lat: 12.9825,
      lng: 77.6095,
      privateEvidence: 'painted initials on inner tag | orange carabiner inside',
      handover: 'Sports Complex Reception',
    },
    true,
    { attributes: decoyAttributes, attributeSource: 'synthetic', image: decoySvg }
  );

  await addReport(
    data,
    'owner',
    {
      type: 'lost',
      name: 'Midnight navy commuter backpack',
      category: 'Backpack & Bags',
      description:
        'Navy waxed canvas commuter backpack with striped front pocket, brass snap, and side bottle sleeve. Left near campus study tables.',
      color: 'navy',
      brand: 'Fjallraven',
      location: 'Main Campus Library Cafe Courtyard',
      date: lostTime,
      lat: 12.9714,
      lng: 77.5944,
      privateEvidence: 'crescent moon pin inside pocket | green zipper stitching',
    },
    true,
    { attributes: baseAttributes, attributeSource: 'synthetic', image: backpackSvg }
  );
}
