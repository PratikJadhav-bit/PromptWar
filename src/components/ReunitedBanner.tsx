import React from 'react';
import type { PublicClaim, PublicReport, RecoveryRecord } from '@shared/types';
import { downloadSanitizedReceipt, formatShortDate } from '@/lib/api';
import { CheckCircle2, Download, Printer, Sparkles } from 'lucide-react';

interface ReunitedBannerProps {
  claim: PublicClaim;
  lost: PublicReport | undefined;
  found: PublicReport | undefined;
  recovery: RecoveryRecord | undefined;
}

export function ReunitedBanner({ claim, lost, found, recovery }: ReunitedBannerProps) {
  // Never show successful recovery experience before backend confirmation
  if (claim.status !== 'recovered' || !claim.recoveredAt) {
    return null;
  }

  const elapsedMinutes =
    recovery?.elapsedMinutes ??
    (lost?.createdAt
      ? Math.max(0, Math.round((Date.parse(claim.recoveredAt) - Date.parse(lost.createdAt)) / 60_000))
      : null);

  const caseNumber = lost?.caseNumber || found?.caseNumber || claim.id.slice(-6).toUpperCase();
  const handoverPlace = recovery?.place || claim.place || 'Designated handover desk';

  return (
    <section
      aria-label="Reunited case closed summary"
      className="print-only-card relative overflow-hidden border-2 border-[#161616] bg-[#C6FF38] p-5 shadow-[6px_6px_0_#161616]"
    >
      {/* Celebratory Yellow/Lime Geometric Accent Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 border-2 border-[#161616] bg-[#FFD600] px-2.5 py-1 text-xs font-bold rc-mono">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            REUNITED // BACKEND CONFIRMED
          </div>
          <h3 className="text-2xl font-bold sm:text-3xl">
            <CheckCircle2 className="mr-2 inline h-7 w-7 align-text-bottom" aria-hidden="true" />
            {lost?.name || 'Item'} safely returned!
          </h3>
          <p className="max-w-[56ch] text-sm font-medium text-[#161616]">
            Single-use recovery code verified by the finder. Both lost and found case files are now
            closed permanently to prevent replay.
          </p>
        </div>

        {/* Animated Case-Closed Stamp */}
        <div
          aria-hidden="true"
          className="rc-stamp border-4 border-[#161616] bg-[#FFD600] px-4 py-2 text-center shadow-[3px_3px_0_#161616]"
        >
          <div className="text-xs font-bold rc-mono">RECLAIM AI</div>
          <div className="text-lg font-extrabold tracking-wider">CASE CLOSED</div>
        </div>
      </div>

      {/* Recovery Timeline & Summary */}
      <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3">
          <dt className="text-[11px] font-bold rc-mono text-[#4C4940]">CASE NUMBER</dt>
          <dd className="mt-0.5 text-sm font-bold rc-mono">{caseNumber}</dd>
        </div>
        <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3">
          <dt className="text-[11px] font-bold rc-mono text-[#4C4940]">HANDOVER POINT</dt>
          <dd className="mt-0.5 text-sm font-bold">{handoverPlace}</dd>
        </div>
        <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3">
          <dt className="text-[11px] font-bold rc-mono text-[#4C4940]">CONFIRMED AT</dt>
          <dd className="mt-0.5 text-sm font-bold">{formatShortDate(claim.recoveredAt)}</dd>
        </div>
        <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3">
          <dt className="text-[11px] font-bold rc-mono text-[#4C4940]">RESOLUTION TIME</dt>
          <dd className="mt-0.5 text-sm font-bold">
            {elapsedMinutes !== null ? `${elapsedMinutes} min` : 'Recorded'}
          </dd>
        </div>
      </dl>

      {/* Printable & Downloadable Sanitized Receipt Controls */}
      <div className="no-print mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="rc-btn rc-btn-paper text-sm"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print Recovery Receipt
        </button>
        <button
          type="button"
          onClick={() =>
            downloadSanitizedReceipt({
              caseNumber,
              itemName: lost?.name || 'Recovered item',
              category: lost?.category || 'General',
              handoverPlace,
              recoveredAt: claim.recoveredAt!,
              elapsedMinutes,
            })
          }
          className="rc-btn rc-btn-yellow text-sm"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download Sanitized Receipt (.txt)
        </button>
      </div>
    </section>
  );
}
