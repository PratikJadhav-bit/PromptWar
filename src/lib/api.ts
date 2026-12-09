import type { WorkspaceState } from '@shared/types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T = WorkspaceState>(
  endpoint: string,
  body?: unknown,
  options: { idempotencyKey?: string; bearerToken?: string } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }
  if (options.bearerToken) {
    headers['Authorization'] = `Bearer ${options.bearerToken}`;
  }

  const res = await fetch(`/api/v1/${endpoint}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : 'The request could not be completed.';
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, or WebP photograph.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image must be smaller than 8 MB before compression.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 960;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas image processor unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    bitmap.close();
  }
}

export function formatShortDate(iso: string | undefined): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function downloadSanitizedReceipt(receipt: {
  caseNumber: string;
  itemName: string;
  category: string;
  handoverPlace: string;
  recoveredAt: string;
  elapsedMinutes: number | null;
}): void {
  const lines = [
    'RECLAIM AI — DIGITAL LOST & FOUND DETECTIVE AGENCY',
    'OFFICIAL RECOVERY RECEIPT (SENSITIVE EVIDENCE REDACTED)',
    '====================================================',
    `Case Number:      ${receipt.caseNumber}`,
    `Item:             ${receipt.itemName}`,
    `Category:         ${receipt.category}`,
    `Handover Point:   ${receipt.handoverPlace}`,
    `Recovered At:     ${formatShortDate(receipt.recoveredAt)}`,
    `Resolution Time:  ${receipt.elapsedMinutes !== null ? `${receipt.elapsedMinutes} minutes` : 'Recorded'}`,
    'Status:           CASE CLOSED — VERIFIED SINGLE-USE CODE',
    '====================================================',
    'Privacy Note: Protected finder clues, verification answers,',
    'and exact private coordinates are excluded from this receipt.',
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reclaim-receipt-${receipt.caseNumber.toLowerCase()}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
