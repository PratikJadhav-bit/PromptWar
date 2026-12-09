import type { VerificationAttempt, VerificationQuestion } from '../../shared/types.js';
import { sharedTokens, tokenize } from './context.js';
import type { GeminiAdapter } from './gemini.js';

export function buildDeterministicQuestions(
  category: string,
  privateEvidence: string
): VerificationQuestion[] {
  const safeCat = category.toLowerCase();
  const base: VerificationQuestion[] = [
    {
      id: 'q1',
      focus: 'Hidden marking or patch',
      prompt: `What unique inner mark, patch, sticker, or personal detail distinguishes this ${safeCat}?`,
    },
    {
      id: 'q2',
      focus: 'Contents or secondary detail',
      prompt: `What additional detail, stitching, tag, or small item inside would only the owner know?`,
    },
  ];
  if (privateEvidence.includes('|') || privateEvidence.length > 45) {
    base.push({
      id: 'q3',
      focus: 'Wear or placement',
      prompt: 'Where on the item is that distinguishing detail located or what condition is it in?',
    });
  }
  return base;
}

export async function generateQuestionsForClaim(
  category: string,
  publicDescription: string,
  privateEvidence: string,
  options: { demo?: boolean; adapter?: GeminiAdapter | null } = {}
): Promise<VerificationQuestion[]> {
  if (!options.demo && options.adapter) {
    try {
      const generated = await options.adapter.generateVerificationQuestions(
        category,
        publicDescription,
        privateEvidence
      );
      // Guardrail: never leak exact protected multi-character tokens into question text
      const evidenceTokens = [...tokenize(privateEvidence)].filter((w) => w.length >= 5);
      const leaksAnswer = generated.some((q) =>
        evidenceTokens.some((token) => q.prompt.toLowerCase().includes(token))
      );
      if (!leaksAnswer && generated.length >= 2) {
        return generated.slice(0, 4).map((q, idx) => ({
          id: `q${idx + 1}`,
          prompt: q.prompt,
          focus: q.focus,
        }));
      }
    } catch {
      // Fall through safely to deterministic questions
    }
  }
  return buildDeterministicQuestions(category, privateEvidence);
}

export async function assessVerificationAttempt(
  questions: VerificationQuestion[],
  privateEvidence: string,
  answers: string[],
  options: { demo?: boolean; adapter?: GeminiAdapter | null } = {}
): Promise<Omit<VerificationAttempt, 'attemptNumber' | 'submittedAt'>> {
  const joinedAnswers = answers.join(' ');
  const deterministicHits = sharedTokens(privateEvidence, joinedAnswers);
  const evidenceTokens = tokenize(privateEvidence);
  const hitRatio = evidenceTokens.size > 0 ? deterministicHits.length / evidenceTokens.size : 0;

  if (!options.demo && options.adapter) {
    try {
      const ai = await options.adapter.assessClaimAnswers(questions, privateEvidence, answers);
      return {
        answers,
        deterministicHits,
        aiAssessment: {
          ...ai,
          source: 'gemini',
        },
      };
    } catch {
      // Degrade cleanly to deterministic assessment
    }
  }

  const recommendation: 'likely_match' | 'ambiguous' | 'mismatch' =
    hitRatio >= 0.45 || deterministicHits.length >= 2
      ? 'likely_match'
      : deterministicHits.length >= 1
        ? 'ambiguous'
        : 'mismatch';

  return {
    answers,
    deterministicHits,
    aiAssessment: {
      recommendation,
      confidenceNote:
        recommendation === 'likely_match'
          ? 'Deterministic clue check matched multiple protected evidence terms. Finder confirmation required.'
          : recommendation === 'ambiguous'
            ? 'Partial keyword overlap detected; finder manual inspection is required.'
            : 'No direct overlap with protected finder keywords; review carefully before deciding.',
      matchedClues: deterministicHits,
      gaps: recommendation === 'likely_match' ? [] : ['Protected clue details need manual finder verification.'],
      source: 'deterministic',
    },
  };
}
