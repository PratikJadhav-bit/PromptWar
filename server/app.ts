import express from 'express';
import os from 'node:os';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { roleSchema, sessionSchema, settingsSchema } from '../shared/schemas.js';
import type { DemoRole } from '../shared/types.js';
import {
  HttpFault,
  RateLimiter,
  assertCondition,
  digest,
  redactSensitive,
  securityHeaders,
  signSession,
  uid,
  verifySessionCookie,
  type SessionPayload,
} from './security.js';
import {
  FirestoreStore,
  LocalStore,
  getFirebaseApp,
  type WorkspaceRepository,
} from './store.js';
import {
  addReport,
  advanceClaim,
  buildWorkspaceState,
  openClaim,
  seedDemoWorkspace,
} from './workflow.js';
import { randomBytes } from 'node:crypto';

const HERE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = existsSync(path.resolve(HERE_DIR, '..', 'client', 'index.html'))
  ? path.resolve(HERE_DIR, '..', '..')
  : path.resolve(HERE_DIR, '..');

export interface CreateAppOptions {
  production?: boolean;
  repo?: WorkspaceRepository;
  secret?: string;
  clientDistDir?: string;
}

export function createApp(opts: CreateAppOptions = {}) {
  const prod = opts.production ?? process.env.NODE_ENV === 'production';
  const useFirestore = process.env.STORE === 'firestore' || (prod && Boolean(process.env.GOOGLE_CLOUD_PROJECT));
  const secret =
    opts.secret ||
    process.env.SESSION_SECRET ||
    (!prod ? randomBytes(32).toString('hex') : '');

  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters in production.');
  }

  const defaultDataDir = process.env.VERCEL
    ? path.join(os.tmpdir(), '.reclaim-data')
    : path.join(DEFAULT_ROOT_DIR, '.reclaim-data');

  const repo: WorkspaceRepository =
    opts.repo ||
    (useFirestore
      ? new FirestoreStore()
      : new LocalStore(process.env.DATA_DIR || defaultDataDir));

  const clientDistDir =
    opts.clientDistDir ||
    [
      path.resolve(process.cwd(), 'dist', 'client'),
      path.resolve(HERE_DIR, '..', 'client'),
      path.resolve(DEFAULT_ROOT_DIR, 'dist', 'client'),
    ].find((dir) => existsSync(path.join(dir, 'index.html'))) ||
    path.join(DEFAULT_ROOT_DIR, 'dist', 'client');
  const limiter = new RateLimiter();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeaders(prod));
  app.use(express.json({ limit: '3mb' }));

  const setSessionCookie = (res: express.Response, payload: SessionPayload) => {
    const token = signSession(payload, secret);
    const flags = [
      `reclaim=${token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Strict',
      'Max-Age=86400',
      prod ? 'Secure' : '',
    ]
      .filter(Boolean)
      .join('; ');
    res.setHeader('Set-Cookie', flags);
  };

  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'reclaim-ai',
      store: repo.kind,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // Origin / CSRF guard for mutating API routes
  app.use('/api/v1', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    limiter.check(`ip:${req.ip || req.socket.remoteAddress || 'unknown'}`, 600);

    if (req.method === 'POST') {
      const origin = req.headers.origin;
      const host = req.headers.host;
      if (origin && host) {
        let parsed: URL;
        try {
          parsed = new URL(origin);
        } catch {
          return next(new HttpFault(403, 'Invalid request origin.'));
        }
        const devAllowed = !prod && process.env.DEV_ORIGIN === origin;
        if (parsed.host !== host && !devAllowed) {
          return next(new HttpFault(403, 'Cross-origin POST requests are blocked.'));
        }
      }
    }
    next();
  });

  app.post('/api/v1/logout', (_req, res) => {
    res.setHeader(
      'Set-Cookie',
      `reclaim=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${prod ? '; Secure' : ''}`
    );
    res.status(200).json({ signedOut: true });
  });

  app.post('/api/v1/session', async (req, res, next) => {
    try {
      limiter.check(`session:${req.ip || 'unknown'}`, 40);
      const { demo } = sessionSchema.parse(req.body);
      const payload: SessionPayload = {
        demo,
        space: uid(),
        role: 'owner',
        authProvider: demo ? 'demo' : 'local',
        exp: Date.now() + 86_400_000,
      };

      const authHeader = req.headers.authorization;
      if (!demo && (authHeader || (prod && process.env.REQUIRE_FIREBASE_AUTH === 'true'))) {
        const tokenMatch = /^Bearer (.+)$/.exec(authHeader || '');
        assertCondition(tokenMatch?.[1], 401, 'Firebase ID token is required.');
        try {
          const { getAuth } = await import('firebase-admin/auth');
          const decoded = await getAuth(await getFirebaseApp()).verifyIdToken(tokenMatch[1], true);
          payload.user = decoded.uid;
          payload.authProvider = 'firebase';
          payload.space = 'live-shared';
        } catch {
          throw new HttpFault(401, 'Firebase authentication verification failed.');
        }
      } else if (!demo) {
        payload.user = uid();
        payload.authProvider = 'local';
        payload.space = 'local-members';
      }

      const actorId = payload.user || payload.role;
      const out = await repo.change(payload.space, async (data) => {
        if (demo) {
          await seedDemoWorkspace(data);
        }
        data.users[actorId] ??= {
          id: actorId,
          name: demo ? 'Campus Owner' : 'Workspace Member',
          authProvider: payload.authProvider,
          notifications: true,
          privacyShareCoords: true,
          createdAt: new Date().toISOString(),
        };
        return buildWorkspaceState(data, actorId, payload.role, demo, repo.kind);
      });

      setSessionCookie(res, payload);
      res.status(200).json(out);
    } catch (err) {
      next(err);
    }
  });

  const requireSession = (req: express.Request): SessionPayload =>
    verifySessionCookie(req.headers.cookie, secret);

  app.get('/api/v1/state', async (req, res, next) => {
    try {
      const sess = requireSession(req);
      const actorId = sess.user || sess.role;
      limiter.check(digest(`${sess.space}:${actorId}`), 180);
      const out = await repo.change(sess.space, (data) =>
        buildWorkspaceState(data, actorId, sess.role, sess.demo, repo.kind)
      );
      res.status(200).json(out);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/v1/role', async (req, res, next) => {
    try {
      const sess = requireSession(req);
      assertCondition(sess.demo, 403, 'Role switching is restricted to isolated demo sessions.');
      const { role } = roleSchema.parse(req.body);
      sess.role = role;
      const actorId = sess.role;
      const out = await repo.change(sess.space, (data) => {
        data.users[actorId] ??= {
          id: actorId,
          name: role === 'finder' ? 'Campus Finder' : 'Campus Owner',
          authProvider: 'demo',
          notifications: true,
          privacyShareCoords: true,
          createdAt: new Date().toISOString(),
        };
        return buildWorkspaceState(data, actorId, sess.role, sess.demo, repo.kind);
      });
      setSessionCookie(res, sess);
      res.status(200).json(out);
    } catch (err) {
      next(err);
    }
  });

  const handleMutation = (
    routeKey: string,
    handler: (
      req: express.Request,
      sess: SessionPayload,
      actorId: string,
      data: import('./store.js').WorkspaceData
    ) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void
  ): express.RequestHandler => {
    return async (req, res, next) => {
      try {
        const sess = requireSession(req);
        const actorId = sess.user || sess.role;
        limiter.check(digest(`${sess.space}:${actorId}`), 180);

        const rawIdem = req.headers['idempotency-key'];
        if (rawIdem !== undefined) {
          assertCondition(
            typeof rawIdem === 'string' && rawIdem.length > 0 && rawIdem.length <= 120,
            400,
            'Invalid Idempotency-Key header.'
          );
        }

        const out = await repo.change(sess.space, async (data) => {
          const reqId = rawIdem ? digest(`${actorId}:${routeKey}:${rawIdem}`) : '';
          const bodyHash = digest(JSON.stringify(req.body ?? {}));
          if (reqId && data.requests[reqId]) {
            assertCondition(
              data.requests[reqId].body === bodyHash,
              409,
              'Idempotency-Key already used with different request data.'
            );
            return buildWorkspaceState(data, actorId, sess.role, sess.demo, repo.kind);
          }

          const extra = (await handler(req, sess, actorId, data)) || {};
          if (reqId && !('failure' in extra)) {
            data.requests[reqId] = { body: bodyHash };
          }
          return {
            ...buildWorkspaceState(data, actorId, sess.role, sess.demo, repo.kind),
            ...extra,
          };
        });

        if ('failure' in out && Array.isArray(out.failure)) {
          throw new HttpFault(out.failure[0] as number, out.failure[1] as string);
        }
        res.status(200).json(out);
      } catch (err) {
        next(err);
      }
    };
  };

  app.post(
    '/api/v1/reports',
    handleMutation('reports', async (req, sess, actorId, data) => {
      const report = await addReport(data, actorId, req.body, sess.demo);
      return { createdReportId: report.id };
    })
  );

  app.post(
    '/api/v1/claims',
    handleMutation('claims', async (req, sess, actorId, data) => {
      await openClaim(data, actorId, req.body, sess.demo);
    })
  );

  app.post(
    '/api/v1/settings',
    handleMutation('settings', (_req, _sess, actorId, data) => {
      const updates = settingsSchema.parse(_req.body);
      const user = data.users[actorId];
      assertCondition(user, 404, 'User profile not found.');
      Object.assign(user, updates);
    })
  );

  app.post(
    '/api/v1/notifications/read',
    handleMutation('notifications-read', (_req, _sess, actorId, data) => {
      for (const notif of Object.values(data.notifications)) {
        if (notif.userId === actorId) {
          notif.read = true;
        }
      }
    })
  );

  app.post(
    '/api/v1/claims/:id/:action',
    handleMutation('claim-action', async (req, sess, actorId, data) => {
      const id = String(req.params.id || '');
      const action = String(req.params.action || '');
      assertCondition(/^[\da-f]+$/i.test(id), 400, 'Invalid claim ID.');
      assertCondition(
        ['answers', 'approve', 'reject', 'handover', 'recover'].includes(action),
        404,
        'Unknown claim action.'
      );
      return advanceClaim(
        data,
        actorId,
        id,
        action as 'answers' | 'approve' | 'reject' | 'handover' | 'recover',
        req.body,
        sess.demo
      );
    })
  );

  app.use('/api', (_req, _res, next) => {
    next(new HttpFault(404, 'Unknown API endpoint.'));
  });

  // Static frontend assets + SPA fallback
  if (existsSync(clientDistDir)) {
    app.use(
      express.static(clientDistDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  // Centralized error handler with log redaction
  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (res.headersSent) return;
    if (err instanceof z.ZodError) {
      const fields = err.issues.map((issue) => issue.path.join('.') || 'input').join(', ');
      res.status(400).json({ error: `Validation failed for: ${fields}` });
      return;
    }
    if (err instanceof HttpFault) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const status = (err as { status?: number })?.status;
    if (status === 413) {
      res.status(413).json({ error: 'Request payload exceeds maximum limit.' });
      return;
    }
    if (status === 400 && (err as { type?: string })?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON payload.' });
      return;
    }
    console.error('[reclaim-api-error]', {
      path: req.path,
      method: req.method,
      detail: redactSensitive((err as Error)?.message || 'Unexpected error'),
    });
    res.status(500).json({ error: 'The operation could not be completed.' });
  });

  return app;
}
