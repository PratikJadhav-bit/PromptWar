import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  AgentEvent,
  ClaimRecord,
  InternalReport,
  MatchRecord,
  NotificationRecord,
  PrivateEvidenceRecord,
  RecoveryRecord,
  UserProfile,
} from '../shared/types.js';
import { assertCondition, digest, uid } from './security.js';

export interface WorkspaceData {
  users: Record<string, UserProfile>;
  reports: Record<string, InternalReport>;
  privateEvidence: Record<string, PrivateEvidenceRecord>;
  matches: Record<string, MatchRecord>;
  claims: Record<string, ClaimRecord>;
  recoveries: Record<string, RecoveryRecord>;
  notifications: Record<string, NotificationRecord>;
  events: Record<string, AgentEvent>;
  requests: Record<string, { body: string }>;
}

export const COLLECTIONS: (keyof WorkspaceData)[] = [
  'users',
  'reports',
  'privateEvidence',
  'matches',
  'claims',
  'recoveries',
  'notifications',
  'events',
  'requests',
];

export function createInitialData(): WorkspaceData {
  return {
    users: {},
    reports: {},
    privateEvidence: {},
    matches: {},
    claims: {},
    recoveries: {},
    notifications: {},
    events: {},
    requests: {},
  };
}

export interface WorkspaceRepository {
  readonly kind: 'local' | 'firestore' | 'memory';
  change<T>(space: string, fn: (data: WorkspaceData) => Promise<T> | T): Promise<T>;
}

const spaceLocks = new Map<string, Promise<void>>();

async function withSpaceLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = spaceLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  spaceLocks.set(key, current);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (spaceLocks.get(key) === current) {
      spaceLocks.delete(key);
    }
  }
}

export class MemoryStore implements WorkspaceRepository {
  readonly kind = 'memory' as const;
  private spaces = new Map<string, WorkspaceData>();

  async change<T>(space: string, fn: (data: WorkspaceData) => Promise<T> | T): Promise<T> {
    return withSpaceLock(space, async () => {
      const current = this.spaces.get(space) ?? createInitialData();
      const draft = structuredClone(current);
      const result = await fn(draft);
      this.spaces.set(space, draft);
      return result;
    });
  }
}

export class LocalStore implements WorkspaceRepository {
  readonly kind = 'local' as const;
  private root: string;

  constructor(root: string) {
    this.root = root;
  }

  async change<T>(space: string, fn: (data: WorkspaceData) => Promise<T> | T): Promise<T> {
    return withSpaceLock(space, async () => {
      await mkdir(this.root, { recursive: true, mode: 0o700 });
      const file = path.join(this.root, `${digest(space)}.json`);
      let data: WorkspaceData;
      try {
        const raw = await readFile(file, 'utf8');
        data = { ...createInitialData(), ...(JSON.parse(raw) as Partial<WorkspaceData>) };
      } catch (err: unknown) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
        data = createInitialData();
      }
      const result = await fn(data);
      const tmp = `${file}.${uid()}.tmp`;
      await writeFile(tmp, JSON.stringify(data), { mode: 0o600 });
      await rename(tmp, file);
      return result;
    });
  }
}

export async function getFirebaseApp() {
  const { getApps, initializeApp, applicationDefault } = await import('firebase-admin/app');
  const existing = getApps()[0];
  if (existing) return existing;
  return initializeApp({
    credential: applicationDefault(),
    projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || undefined,
    storageBucket: process.env.GCS_BUCKET || process.env.FIREBASE_STORAGE_BUCKET || undefined,
  });
}

export class FirestoreStore implements WorkspaceRepository {
  readonly kind = 'firestore' as const;

  async change<T>(space: string, fn: (data: WorkspaceData) => Promise<T> | T): Promise<T> {
    const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
    const db = getFirestore(await getFirebaseApp());
    const root = db.collection('reclaimSpaces').doc(digest(space));

    const meta = await root.get();
    const version = (meta.get('version') as number | undefined) ?? 0;
    const snapshots = await Promise.all(COLLECTIONS.map((col) => root.collection(col).get()));

    const data = createInitialData();
    snapshots.forEach((snap, idx) => {
      const col = COLLECTIONS[idx];
      if (!col) return;
      snap.forEach((doc) => {
        (data[col] as Record<string, unknown>)[doc.id] = doc.data();
      });
    });

    const original = JSON.parse(JSON.stringify(data)) as WorkspaceData;
    const result = await fn(data);

    const updates: Array<[FirebaseFirestore.DocumentReference, Record<string, unknown>]> = [];
    for (const col of COLLECTIONS) {
      for (const [id, value] of Object.entries(data[col])) {
        if (JSON.stringify(value) !== JSON.stringify((original[col] as Record<string, unknown>)[id])) {
          updates.push([
            root.collection(col).doc(id),
            JSON.parse(JSON.stringify(value)) as Record<string, unknown>,
          ]);
        }
      }
    }

    if (updates.length > 0) {
      await db.runTransaction(async (tx) => {
        const current = await tx.get(root);
        const currentVersion = (current.get('version') as number | undefined) ?? 0;
        assertCondition(currentVersion === version, 409, 'Workspace updated concurrently. Please retry.');
        for (const [ref, docData] of updates) {
          tx.set(ref, docData);
        }
        tx.set(root, { version: FieldValue.increment(1), updatedAt: new Date().toISOString() }, { merge: true });
      });
    }

    return result;
  }
}

export async function uploadPrivateMediaToGcs(
  reportId: string,
  base64JpegDataUrl: string
): Promise<string | undefined> {
  const bucketName = process.env.GCS_BUCKET || process.env.FIREBASE_STORAGE_BUCKET;
  if (!bucketName || !base64JpegDataUrl.startsWith('data:image/jpeg;base64,')) {
    return undefined;
  }
  const { getStorage } = await import('firebase-admin/storage');
  const bucket = getStorage(await getFirebaseApp()).bucket(bucketName);
  const key = `reports/${reportId}/sanitized.jpg`;
  const raw = Buffer.from(base64JpegDataUrl.slice('data:image/jpeg;base64,'.length), 'base64');
  await bucket.file(key).save(raw, {
    contentType: 'image/jpeg',
    resumable: false,
    metadata: { cacheControl: 'private, max-age=3600' },
  });
  return key;
}
