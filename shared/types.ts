export type ReportType = 'lost' | 'found';
export type ReportStatus = 'open' | 'matched' | 'recovered' | 'closed';
export type DemoRole = 'owner' | 'finder';

export type ClaimStatus =
  | 'questioning'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'handover'
  | 'recovered';

export type WorkflowStage =
  | 'report_created'
  | 'evidence_extracted'
  | 'candidates_identified'
  | 'matches_ranked'
  | 'notifications_sent'
  | 'ownership_verified'
  | 'finder_approval'
  | 'secure_handover'
  | 'case_resolved';

export interface ItemDNA {
  category: string;
  brand: string;
  colors: string[];
  material: string;
  shape: string;
  markings: string[];
  damage: string[];
  accessories: string[];
  descriptionAttributes: string[];
  uncertain: string[];
}

export interface ImageMetadata {
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  exifStripped: boolean;
  storageKey?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  authProvider: 'demo' | 'local' | 'firebase';
  notifications: boolean;
  privacyShareCoords: boolean;
  createdAt: string;
}

export interface InternalReport {
  id: string;
  caseNumber: string;
  ownerId: string;
  type: ReportType;
  name: string;
  category: string;
  description: string;
  color: string;
  brand: string;
  location: string;
  date: string;
  image: string;
  imageMeta?: ImageMetadata;
  lat?: number;
  lng?: number;
  attributes: ItemDNA | null;
  attributeSource: 'gemini' | 'heuristic' | 'synthetic' | 'none';
  status: ReportStatus;
  workflowStage: WorkflowStage;
  createdAt: string;
}

export interface PublicReport {
  id: string;
  caseNumber: string;
  ownerId: string;
  type: ReportType;
  name: string;
  category: string;
  description: string;
  color: string;
  brand: string;
  location: string;
  date: string;
  image: string;
  imageMeta?: ImageMetadata;
  approximateArea: {
    label: string;
    hasCoords: boolean;
    distanceKm?: number;
    uncertaintyKm: number;
    // Publicly bucketed coordinates rounded to ~500m grid so exact private location is never leaked
    gridLat?: number;
    gridLng?: number;
  };
  itemDna: ItemDNA | null;
  attributeSource: 'gemini' | 'heuristic' | 'synthetic' | 'none';
  status: ReportStatus;
  workflowStage: WorkflowStage;
  createdAt: string;
}

export interface PrivateEvidenceRecord {
  reportId: string;
  value: string;
  handover: string;
}

export interface EvidenceNode {
  key: 'visual' | 'description' | 'location' | 'time' | 'attributes';
  label: string;
  weight: number;
  score: number;
  available: boolean;
  explanation: string;
  similarities: string[];
}

export type MatchLabel =
  | 'Strong potential match'
  | 'Possible match'
  | 'Low-priority candidate';

export interface MatchRecord {
  id: string;
  lostId: string;
  foundId: string;
  score: number;
  coverage: number;
  label: MatchLabel;
  evidence: EvidenceNode[];
  contradictions: string[];
  missing: string[];
  distanceKm: number | null;
  timeDeltaHours: number | null;
  mode: 'gemini' | 'local' | 'synthetic' | 'degraded';
  createdAt: string;
}

export interface VerificationQuestion {
  id: string;
  prompt: string;
  focus: string;
}

export interface VerificationAttempt {
  attemptNumber: number;
  answers: string[];
  deterministicHits: string[];
  aiAssessment?: {
    recommendation: 'likely_match' | 'ambiguous' | 'mismatch';
    confidenceNote: string;
    matchedClues: string[];
    gaps: string[];
    source: 'gemini' | 'deterministic';
  };
  submittedAt: string;
}

export interface ClaimRecord {
  id: string;
  matchId: string;
  owner: string;
  finder: string;
  status: ClaimStatus;
  questions: VerificationQuestion[];
  attempts: number;
  attemptHistory: VerificationAttempt[];
  answers?: string[];
  place?: string;
  codeExpiresAt?: string;
  codeAttempts?: number;
  hash?: string;
  salt?: string;
  recoveredAt?: string;
  createdAt: string;
  expiresAt: string;
}

export interface PublicClaim {
  id: string;
  matchId: string;
  owner: string;
  finder: string;
  status: ClaimStatus;
  questions: VerificationQuestion[];
  attempts: number;
  attemptSummary: {
    attemptNumber: number;
    deterministicHits: string[];
    aiAssessment?: VerificationAttempt['aiAssessment'];
    submittedAt: string;
  }[];
  answers?: string[];
  privateEvidence?: string;
  handoverPreference?: string;
  place?: string;
  codeExpiresAt?: string;
  recoveredAt?: string;
  createdAt: string;
  expiresAt: string;
}

export interface RecoveryRecord {
  id: string;
  claimId: string;
  matchId: string;
  lostReportId: string;
  foundReportId: string;
  place: string;
  recoveredAt: string;
  elapsedMinutes: number | null;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  kind: 'match' | 'claim' | 'handover' | 'recovery' | 'system';
  title: string;
  message: string;
  read: boolean;
  linkRoute?: string;
  createdAt: string;
}

export interface AgentEvent {
  id: string;
  reportId: string;
  agent: 'Intake' | 'Vision' | 'Context' | 'Matching' | 'Verification' | 'Notification' | 'Recovery' | 'Orchestrator';
  status: 'completed' | 'degraded' | 'skipped';
  message: string;
  createdAt: string;
}

export interface IntegrationStatus {
  store: 'firestore' | 'local';
  geminiConfigured: boolean;
  geminiModel: string | null;
  firebaseAuthConfigured: boolean;
  googleMapsConfigured: boolean;
  googleMapsApiKey: string | null;
  gcsConfigured: boolean;
}

export interface WorkspaceState {
  role: DemoRole;
  user: {
    id: string;
    name: string;
    authProvider: 'demo' | 'local' | 'firebase';
  };
  settings: {
    name: string;
    notifications: boolean;
    privacyShareCoords: boolean;
  };
  demo: boolean;
  integrations: IntegrationStatus;
  reports: PublicReport[];
  matches: MatchRecord[];
  claims: PublicClaim[];
  recoveries: RecoveryRecord[];
  notifications: NotificationRecord[];
  events: AgentEvent[];
  demoHints: string[];
}
