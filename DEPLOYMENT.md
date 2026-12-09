# RECLAIM AI — Cloud Run Deployment Guide

## Prerequisites

- Google Cloud project with Cloud Run, Cloud Build, Artifact Registry, Cloud Firestore (Native mode), and Secret Manager APIs enabled.
- `gcloud` CLI authenticated with permissions to deploy Cloud Run services and access secrets.
- `GEMINI_API_KEY` stored in Google Cloud Secret Manager (recommended) or injected as a secret environment variable.

## Environment Variables

See `.env.example` for all supported variables:
- `PORT`: Automatically provided by Cloud Run (default `8080`, server binds `0.0.0.0`).
- `NODE_ENV=production`
- `SESSION_SECRET`: Random 32+ character secret from Secret Manager.
- `STORE=firestore`: Enables Cloud Firestore persistence via Application Default Credentials.
- `GOOGLE_CLOUD_PROJECT`: Your GCP project ID.
- `GEMINI_API_KEY`: Server-side Gemini API key from Secret Manager.
- `GEMINI_MODEL=gemini-2.5-flash` (optional override).
- `GOOGLE_MAPS_API_KEY`: Optional Maps Static API key for Recovery Radar live map previews.

## Deploy Command

```bash
gcloud run deploy reclaim-antigravity \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --max-instances 2 \
  --set-env-vars "NODE_ENV=production,STORE=firestore,GEMINI_MODEL=gemini-2.5-flash" \
  --set-secrets "SESSION_SECRET=reclaim-session-secret:latest,GEMINI_API_KEY=reclaim-gemini-key:latest"
```

## Post-Deployment Verification

1. Verify `GET https://<SERVICE_URL>/healthz` returns `{"ok":true,...}`.
2. Open `https://<SERVICE_URL>/` in a fresh browser session.
3. Click **Experience the AI Detective** and complete the full 90-second workflow through **CASE CLOSED**.
4. Inspect Cloud Run logs to verify zero uncaught exceptions or leaked secrets.
