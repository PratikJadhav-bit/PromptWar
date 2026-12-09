import { z } from 'zod';

export const REPORT_CATEGORIES = [
  'Backpack & Bags',
  'Electronics',
  'Keys',
  'Wallet',
  'Bottle',
  'Camera',
  'Headphones',
  'Clothing',
  'Documents',
  'Other',
] as const;

export type EvidenceWeightKey = 'visual' | 'description' | 'location' | 'time' | 'attributes';

export const WEIGHTS: Readonly<Record<EvidenceWeightKey, number>> = Object.freeze({
  visual: 35,
  description: 25,
  location: 15,
  time: 15,
  attributes: 10,
});

const shortString = z.string().trim().max(100);
const shortList = z.array(shortString).max(8);

export const itemDnaSchema = z
  .object({
    category: shortString,
    brand: shortString,
    colors: shortList,
    material: shortString,
    shape: shortString,
    markings: shortList,
    damage: shortList,
    accessories: shortList,
    descriptionAttributes: shortList,
    uncertain: shortList,
  })
  .strict();

export const visionOutputSchema = z
  .object({
    category: shortString,
    brand: shortString,
    colors: shortList,
    shape: shortString,
    material: shortString,
    markings: shortList,
    damage: shortList,
    accessories: shortList,
    uncertain: shortList,
  })
  .strict();

export const semanticOutputSchema = z
  .object({
    similarity: z.number().min(0).max(1),
    rationale: z.string().trim().max(240).optional(),
  })
  .strict();

export const verificationQuestionsOutputSchema = z
  .object({
    questions: z
      .array(
        z.object({
          prompt: z.string().trim().min(8).max(200),
          focus: z.string().trim().min(2).max(60),
        })
      )
      .min(2)
      .max(4),
  })
  .strict();

export const verificationAssessmentOutputSchema = z
  .object({
    recommendation: z.enum(['likely_match', 'ambiguous', 'mismatch']),
    confidenceNote: z.string().trim().min(5).max(260),
    matchedClues: z.array(z.string().trim().max(80)).max(6),
    gaps: z.array(z.string().trim().max(80)).max(6),
  })
  .strict();

const boundedString = (max: number, min = 0) => z.string().trim().min(min).max(max);

export const createReportSchema = z
  .object({
    type: z.enum(['lost', 'found']),
    name: boundedString(100, 2),
    category: boundedString(50, 2),
    description: boundedString(700, 5),
    color: boundedString(60).default(''),
    brand: boundedString(80).default(''),
    location: boundedString(120, 2),
    date: boundedString(40, 4).refine(
      (v) => Number.isFinite(Date.parse(v)),
      'Provide a valid date and time.'
    ),
    privateEvidence: boundedString(500, 3),
    handover: boundedString(160).default(''),
    image: boundedString(3_000_000).nullable().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .strict();

export const openClaimSchema = z
  .object({
    matchId: boundedString(120, 1),
  })
  .strict();

export const submitAnswersSchema = z
  .object({
    answers: z.array(boundedString(300, 1)).min(2).max(4),
  })
  .strict();

export const handoverSchema = z
  .object({
    place: boundedString(160, 2),
  })
  .strict();

export const recoverSchema = z
  .object({
    code: boundedString(16, 4),
  })
  .strict();

export const settingsSchema = z
  .object({
    name: boundedString(60, 1).optional(),
    notifications: z.boolean().optional(),
    privacyShareCoords: z.boolean().optional(),
  })
  .strict();

export const sessionSchema = z
  .object({
    demo: z.boolean(),
  })
  .strict();

export const roleSchema = z
  .object({
    role: z.enum(['owner', 'finder']),
  })
  .strict();
