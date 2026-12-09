import { WEIGHTS, itemDnaSchema } from '../../shared/schemas.js';
import type {
  EvidenceNode,
  InternalReport,
  ItemDNA,
  MatchLabel,
  MatchRecord,
} from '../../shared/types.js';

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'my',
  'at',
  'with',
  'of',
  'found',
  'lost',
  'is',
  'it',
  'in',
  'on',
  'near',
  'for',
  'to',
]);

export function tokenize(value: unknown): Set<string> {
  const raw = Array.isArray(value) ? value.join(' ') : String(value ?? '');
  const matches = raw.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(matches.filter((w) => !STOP_WORDS.has(w)));
}

export function publicTextOf(report: Pick<InternalReport, 'name' | 'description' | 'brand' | 'color'>): string {
  return [report.name, report.brand, report.color, report.description]
    .filter(Boolean)
    .join(' ')
    .slice(0, 1400);
}

export function diceOverlap(a: unknown, b: unknown): number | null {
  const left = tokenize(a);
  const right = tokenize(b);
  if (left.size === 0 || right.size === 0) return null;
  let shared = 0;
  for (const token of left) {
    if (right.has(token)) shared += 1;
  }
  return (2 * shared) / (left.size + right.size);
}

export function sharedTokens(a: unknown, b: unknown): string[] {
  const left = tokenize(a);
  const right = tokenize(b);
  const hits: string[] = [];
  for (const token of left) {
    if (right.has(token)) hits.push(token);
  }
  return hits.slice(0, 8);
}

const toRadians = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(
  lat1: number | undefined | null,
  lng1: number | undefined | null,
  lat2: number | undefined | null,
  lng2: number | undefined | null
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    ![lat1, lng1, lat2, lng2].every(Number.isFinite) ||
    Math.abs(lat1) > 90 ||
    Math.abs(lat2) > 90 ||
    Math.abs(lng1) > 180 ||
    Math.abs(lng2) > 180
  ) {
    return null;
  }
  const h =
    Math.sin(toRadians(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(toRadians(lng2 - lng1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function temporalAnalysis(
  lost: Pick<InternalReport, 'date'>,
  found: Pick<InternalReport, 'date'>
): {
  value: number | null;
  hoursDelta: number | null;
  conflict?: string;
  explanation: string;
} {
  const lostMs = Date.parse(lost.date);
  const foundMs = Date.parse(found.date);
  if (!Number.isFinite(lostMs) || !Number.isFinite(foundMs)) {
    return {
      value: null,
      hoursDelta: null,
      explanation: 'At least one report is missing a valid observation timestamp.',
    };
  }
  const hours = (foundMs - lostMs) / 3_600_000;
  if (hours < -0.5) {
    return {
      value: 0,
      hoursDelta: Math.round(hours * 10) / 10,
      conflict: 'Found timestamp precedes the reported loss time.',
      explanation: 'Recorded timestamps appear in reverse chronological order.',
    };
  }
  const safeHours = Math.max(0, hours);
  const value = safeHours <= 24 ? 1 : safeHours <= 168 ? 0.8 : safeHours <= 720 ? 0.45 : 0.15;
  const label =
    safeHours < 24
      ? `${Math.max(1, Math.round(safeHours))} hr(s)`
      : `${Math.round(safeHours / 24)} day(s)`;
  return {
    value,
    hoursDelta: Math.round(safeHours * 10) / 10,
    explanation: `Found approximately ${label} after the reported loss.`,
  };
}

const normalize = (s: unknown) => String(s ?? '').trim().toLowerCase();

export function eligibleCandidate(
  report: Pick<InternalReport, 'id' | 'type' | 'ownerId' | 'category' | 'status'>,
  other: Pick<InternalReport, 'id' | 'type' | 'ownerId' | 'category' | 'status'>
): boolean {
  if (report.id === other.id) return false;
  if (other.type !== (report.type === 'lost' ? 'found' : 'lost')) return false;
  if (report.ownerId && other.ownerId && report.ownerId === other.ownerId) return false;
  if (['recovered', 'closed'].includes(normalize(other.status))) return false;
  const a = normalize(report.category);
  const b = normalize(other.category);
  if (!a || !b || a === 'other' || b === 'other') return true;
  if (a === b) return true;
  // Allow backpack/bags equivalence
  if ((a.includes('backpack') || a.includes('bag')) && (b.includes('backpack') || b.includes('bag'))) {
    return true;
  }
  return false;
}

export function classifyMatchScore(score: number): MatchLabel {
  if (score >= 85) return 'Strong potential match';
  if (score >= 65) return 'Possible match';
  return 'Low-priority candidate';
}

export function deriveHeuristicItemDna(
  report: Pick<InternalReport, 'category' | 'brand' | 'color' | 'description' | 'name'>
): ItemDNA {
  const desc = `${report.name} ${report.description}`.toLowerCase();
  const materials = ['canvas', 'nylon', 'leather', 'metal', 'steel', 'plastic', 'cotton', 'denim', 'silicone', 'glass'];
  const shapes = ['rectangular', 'cylindrical', 'compact', 'oval', 'rounded', 'flat', 'structured'];
  const accessories = ['strap', 'pocket', 'zipper', 'keychain', 'buckle', 'cap', 'case', 'lanyard', 'earpad', 'lens'];
  const damages = ['scratch', 'frayed', 'scuff', 'dent', 'crack', 'worn', 'tear', 'stain'];
  const colors = report.color
    ? report.color
        .split(/[,/&]+|\band\b/i)
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const findHits = (pool: string[]) => pool.filter((word) => desc.includes(word)).slice(0, 6);
  const keywords = [...tokenize(report.description)].slice(0, 6);

  return {
    category: report.category,
    brand: report.brand || '',
    colors,
    material: findHits(materials)[0] || '',
    shape: findHits(shapes)[0] || '',
    markings: [],
    damage: findHits(damages),
    accessories: findHits(accessories),
    descriptionAttributes: keywords,
    uncertain: ['Derived from public text fields; no verified image observation attached.'],
  };
}

export function parseValidatedDna(raw: unknown): ItemDNA | null {
  const parsed = itemDnaSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function scorePair(
  report: InternalReport,
  candidate: InternalReport,
  options: {
    semantic?: number;
    semanticRationale?: string;
    weights?: typeof WEIGHTS;
    mode?: MatchRecord['mode'];
  } = {}
): Omit<MatchRecord, 'id' | 'lostId' | 'foundId' | 'createdAt'> & { candidateId: string } {
  const weights = options.weights ?? WEIGHTS;
  const keys = Object.keys(WEIGHTS) as Array<keyof typeof WEIGHTS>;
  if (
    keys.some((k) => !Number.isFinite(weights[k]) || weights[k] < 0) ||
    Math.abs(keys.reduce((sum, k) => sum + weights[k], 0) - 100) > 1e-6
  ) {
    throw new Error('Evidence weights must sum to 100.');
  }

  const dnaA = parseValidatedDna(report.attributes);
  const dnaB = parseValidatedDna(candidate.attributes);

  const evidence: EvidenceNode[] = [];
  const contradictions: string[] = [];
  const missing: string[] = [];

  const pushNode = (
    key: EvidenceNode['key'],
    label: string,
    value: number | null,
    explanation: string,
    similarities: string[]
  ) => {
    const available = value !== null;
    if (!available) missing.push(label);
    evidence.push({
      key,
      label,
      weight: weights[key],
      score: available ? Math.round(value * 100) : 0,
      available,
      explanation,
      similarities,
    });
  };

  // 1. Visual evidence (35%) — only scored when both reports have vision/synthetic image DNA
  const visualSignals =
    dnaA && dnaB && report.attributeSource !== 'heuristic' && candidate.attributeSource !== 'heuristic'
      ? (['category', 'colors', 'shape', 'material', 'accessories', 'damage'] as const)
          .map((field) => ({
            field,
            score: diceOverlap(dnaA[field], dnaB[field]),
            hits: sharedTokens(dnaA[field], dnaB[field]),
          }))
          .filter((item): item is { field: (typeof item)['field']; score: number; hits: string[] } => item.score !== null)
      : [];

  const visualAvg =
    visualSignals.length > 0
      ? visualSignals.reduce((s, item) => s + item.score, 0) / visualSignals.length
      : null;

  pushNode(
    'visual',
    'Visual evidence',
    visualAvg,
    visualAvg !== null
      ? `Compared ${visualSignals.length} visual DNA dimensions across both item observations.`
      : 'Comparable visual DNA from item photographs is unavailable.',
    visualSignals.flatMap((s) => s.hits).slice(0, 6)
  );

  // 2. Description evidence (25%)
  const lexical = diceOverlap(publicTextOf(report), publicTextOf(candidate));
  const hasSemantic = typeof options.semantic === 'number' && options.semantic >= 0 && options.semantic <= 1;
  const descScore = hasSemantic ? options.semantic! : lexical;
  pushNode(
    'description',
    'Description evidence',
    descScore,
    hasSemantic
      ? options.semanticRationale || 'Gemini compared both public item descriptions.'
      : lexical !== null
        ? 'Compared overlapping terms in public item descriptions.'
        : 'Public description details are missing.',
    sharedTokens(publicTextOf(report), publicTextOf(candidate))
  );

  // 3. Location evidence (15%)
  const distanceKm = haversineKm(report.lat, report.lng, candidate.lat, candidate.lng);
  const locOverlap = diceOverlap(report.location, candidate.location);
  const locValue =
    distanceKm !== null
      ? distanceKm <= 0.5
        ? 1
        : distanceKm <= 2
          ? 0.82
          : distanceKm <= 10
            ? 0.45
            : 0.1
      : locOverlap;
  if (distanceKm !== null && distanceKm > 25) {
    contradictions.push(`Reported zones are ${Math.round(distanceKm)} km apart.`);
  }
  pushNode(
    'location',
    'Geographic proximity',
    locValue,
    distanceKm !== null
      ? `Approximate areas are ${Math.round(distanceKm * 10) / 10} km apart.`
      : locValue !== null
        ? 'Compared approximate area labels.'
        : 'Approximate location is missing.',
    sharedTokens(report.location, candidate.location)
  );

  // 4. Temporal evidence (15%)
  const lost = report.type === 'lost' ? report : candidate;
  const found = report.type === 'found' ? report : candidate;
  const t = temporalAnalysis(lost, found);
  if (t.conflict) contradictions.push(t.conflict);
  pushNode('time', 'Timeline plausibility', t.value, t.explanation, []);

  // 5. Distinctive attributes (10%)
  const brandA = report.brand || dnaA?.brand || '';
  const brandB = candidate.brand || dnaB?.brand || '';
  const colorA = report.color || dnaA?.colors.join(' ') || '';
  const colorB = candidate.color || dnaB?.colors.join(' ') || '';
  const markingsA = dnaA?.markings ?? [];
  const markingsB = dnaB?.markings ?? [];

  const brandOverlap = diceOverlap(brandA, brandB);
  const colorOverlap = diceOverlap(colorA, colorB);
  const markingsOverlap = diceOverlap(markingsA, markingsB);

  if (brandOverlap === 0) contradictions.push(`Reported brands differ (${brandA} vs ${brandB}).`);
  if (colorOverlap === 0) contradictions.push(`Primary colors differ (${colorA} vs ${colorB}).`);

  const attrVals = [brandOverlap, colorOverlap, markingsOverlap].filter((v): v is number => v !== null);
  const attrAvg = attrVals.length > 0 ? attrVals.reduce((s, v) => s + v, 0) / attrVals.length : null;
  pushNode(
    'attributes',
    'Distinctive attributes',
    attrAvg,
    attrAvg !== null
      ? `Compared ${attrVals.length} public trait dimension(s) (brand, color, markings).`
      : 'No overlapping public trait metadata available.',
    [...sharedTokens(colorA, colorB), ...sharedTokens(markingsA, markingsB)].slice(0, 6)
  );

  const coverage = evidence.reduce((sum, node) => sum + (node.available ? node.weight : 0), 0);
  const rawWeighted = evidence.reduce((sum, node) => sum + (node.weight * node.score) / 100, 0);
  const score = Math.max(0, Math.min(100, Math.round(rawWeighted - contradictions.length * 10)));

  return {
    candidateId: candidate.id,
    score,
    coverage,
    label: classifyMatchScore(score),
    evidence,
    contradictions,
    missing,
    distanceKm: distanceKm !== null ? Math.round(distanceKm * 100) / 100 : null,
    timeDeltaHours: t.hoursDelta,
    mode: options.mode ?? 'local',
  };
}
