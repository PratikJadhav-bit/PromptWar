import { visionOutputSchema } from '../../shared/schemas.js';
import type { AgentEvent, InternalReport, ItemDNA, MatchRecord } from '../../shared/types.js';
import {
  deriveHeuristicItemDna,
  eligibleCandidate,
  parseValidatedDna,
  publicTextOf,
  scorePair,
} from './context.js';
import { createGeminiAdapter, type GeminiAdapter } from './gemini.js';

export interface InvestigationOutput {
  attributes: ItemDNA | null;
  attributeSource: InternalReport['attributeSource'];
  matches: Array<Omit<MatchRecord, 'id' | 'lostId' | 'foundId' | 'createdAt'> & { candidateId: string }>;
  events: Array<Pick<AgentEvent, 'agent' | 'status' | 'message'> & { at: string }>;
  mode: MatchRecord['mode'];
}

export async function investigateReport(
  report: InternalReport,
  candidates: InternalReport[],
  options: {
    demo?: boolean;
    adapter?: GeminiAdapter | null;
  } = {}
): Promise<InvestigationOutput> {
  const events: InvestigationOutput['events'] = [];
  const emit = (
    agent: AgentEvent['agent'],
    status: AgentEvent['status'],
    message: string
  ) => {
    events.push({ agent, status, message, at: new Date().toISOString() });
  };

  const adapter =
    options.demo ? null : options.adapter === undefined ? createGeminiAdapter() : options.adapter;

  let attributes = parseValidatedDna(report.attributes);
  let attributeSource: InternalReport['attributeSource'] = report.attributeSource || 'none';
  let mode: MatchRecord['mode'] = options.demo ? 'synthetic' : adapter ? 'gemini' : 'local';

  // 1. Vision Agent — reuse cached observations if present, else analyze uploaded image or derive heuristic DNA
  if (attributes && attributeSource !== 'none') {
    emit(
      'Vision',
      'completed',
      options.demo
        ? 'Loaded labeled synthetic Item DNA observations.'
        : 'Reused cached validated Item DNA observations.'
    );
  } else if (adapter && report.image) {
    try {
      const vision = visionOutputSchema.parse(await adapter.vision(report.image));
      attributes = {
        ...vision,
        descriptionAttributes: [
          vision.material,
          vision.shape,
          ...vision.colors,
          ...vision.accessories,
        ]
          .filter(Boolean)
          .slice(0, 8),
      };
      attributeSource = 'gemini';
      emit('Vision', 'completed', 'Gemini extracted and schema-validated visual Item DNA.');
    } catch {
      mode = 'degraded';
      attributes = deriveHeuristicItemDna(report);
      attributeSource = 'heuristic';
      emit(
        'Vision',
        'degraded',
        'Gemini vision unavailable; generated text-derived Item DNA with visual evidence unscored.'
      );
    }
  } else {
    attributes = deriveHeuristicItemDna(report);
    attributeSource = 'heuristic';
    emit(
      'Vision',
      'skipped',
      !report.image
        ? 'No photograph provided; visual evidence remains unscored and text DNA was extracted.'
        : 'Gemini API key unavailable; text-derived Item DNA created with visual evidence unscored.'
    );
  }

  const enrichedSource: InternalReport = {
    ...report,
    attributes,
    attributeSource,
  };

  // 2. Context Agent — screen eligible opposite-type candidates before any semantic Gemini call
  const rankOrder = (
    a: { score: number; candidateId: string },
    b: { score: number; candidateId: string }
  ) => b.score - a.score || a.candidateId.localeCompare(b.candidateId);

  const screened = candidates
    .filter((candidate) => eligibleCandidate(enrichedSource, candidate))
    .map((candidate) => ({
      candidate,
      baseline: scorePair(enrichedSource, candidate, { mode }),
    }))
    .sort((a, b) => rankOrder(a.baseline, b.baseline))
    .slice(0, 25);

  emit(
    'Context',
    'completed',
    `Screened ${candidates.length} report(s) and retained ${screened.length} eligible lead(s) for geographic and timeline checks.`
  );

  // 3. Matching Agent — bounded semantic Gemini calls (max 3 top candidates)
  const matches: InvestigationOutput['matches'] = [];
  let semanticCalls = 0;

  for (const { candidate, baseline } of screened) {
    let finalMatch = baseline;
    if (
      adapter &&
      mode !== 'degraded' &&
      semanticCalls < 3 &&
      publicTextOf(enrichedSource) &&
      publicTextOf(candidate)
    ) {
      semanticCalls += 1;
      try {
        const res = await adapter.compare(enrichedSource, candidate);
        finalMatch = scorePair(enrichedSource, candidate, {
          semantic: res.similarity,
          semanticRationale: res.rationale,
          mode: 'gemini',
        });
        emit('Matching', 'completed', `Gemini evaluated semantic description fit for ${candidate.caseNumber}.`);
      } catch {
        mode = 'degraded';
        finalMatch = { ...baseline, mode: 'degraded' };
        emit(
          'Matching',
          'degraded',
          'Gemini description comparison unavailable; applied deterministic lexical similarity.'
        );
      }
    }
    matches.push(finalMatch);
  }

  matches.sort(rankOrder);
  emit(
    'Matching',
    'completed',
    `Ranked ${matches.length} lead(s) with explicit evidence coverage and contradiction penalties.`
  );

  return {
    attributes,
    attributeSource,
    matches,
    events,
    mode,
  };
}
