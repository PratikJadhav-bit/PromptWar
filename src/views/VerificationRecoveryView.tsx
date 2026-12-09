import React, { useState } from 'react';
import type { PublicClaim, WorkspaceState } from '@shared/types';
import { ReunitedBanner } from '@/components/ReunitedBanner';
import { formatShortDate } from '@/lib/api';
import { ArrowRightLeft, CheckCircle2, KeyRound, Lock, ShieldCheck, XCircle } from 'lucide-react';

interface VerificationRecoveryViewProps {
  state: WorkspaceState;
  handoverReceipt: { claimId: string; code: string } | null;
  busy?: boolean;
  onMutate: (
    endpoint: string,
    body: unknown,
    notice: string
  ) => Promise<boolean>;
  onSwitchRole: (role: 'owner' | 'finder') => Promise<void>;
  onNavigate: (route: string) => void;
}

const CUSTODY_STEPS = [
  'Case opened',
  'AI investigating',
  'Potential match',
  'Ownership check',
  'Claim approved',
  'Handover arranged',
  'Item recovered',
];

const STATUS_STAGE: Record<PublicClaim['status'], number> = {
  questioning: 3,
  pending: 3,
  rejected: 3,
  approved: 4,
  handover: 5,
  recovered: 6,
};

export function VerificationRecoveryView({
  state,
  handoverReceipt,
  busy,
  onMutate,
  onSwitchRole,
  onNavigate,
}: VerificationRecoveryViewProps) {
  if (state.claims.length === 0) {
    return (
      <div className="space-y-6">
        <div className="border-b-2 border-[#161616] pb-4">
          <span className="text-xs font-bold rc-mono text-[#4C4940]">
            OWNERSHIP VERIFICATION &amp; RECOVERY CENTER
          </span>
          <h1 className="mt-1 text-3xl font-bold sm:text-5xl">Verification &amp; Recovery</h1>
        </div>
        <div className="rc-card p-6 sm:p-8">
          <h2 className="text-2xl font-bold">No active ownership claims</h2>
          <p className="mt-2 max-w-[54ch] text-sm text-[#4C4940]">
            Inspect a ranked lead on the AI Detective Wall and start an ownership check to verify
            hidden clues and generate a single-use handover code.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('detective')}
              className="rc-btn rc-btn-primary"
            >
              Open AI Detective Wall
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b-2 border-[#161616] pb-4">
        <span className="text-xs font-bold rc-mono text-[#4C4940]">
          CHAIN OF CUSTODY // PROTECTED VERIFICATION &amp; HANDOVER
        </span>
        <h1 className="mt-1 text-3xl font-bold sm:text-5xl">Verification &amp; Recovery</h1>
        <p className="mt-1.5 max-w-[62ch] text-sm text-[#4C4940]">
          Ownership is never auto-approved by AI confidence alone. The finder manually reviews
          protected clue answers before a single-use handover code is issued.
        </p>
      </div>

      <div className="space-y-8">
        {state.claims.map((claim) => (
          <ClaimCard
            key={claim.id}
            claim={claim}
            state={state}
            handoverReceipt={handoverReceipt}
            busy={busy}
            onMutate={onMutate}
            onSwitchRole={onSwitchRole}
          />
        ))}
      </div>
    </div>
  );
}

function ClaimCard({
  claim,
  state,
  handoverReceipt,
  busy,
  onMutate,
  onSwitchRole,
}: {
  claim: PublicClaim;
  state: WorkspaceState;
  handoverReceipt: { claimId: string; code: string } | null;
  busy?: boolean;
  onMutate: (endpoint: string, body: unknown, notice: string) => Promise<boolean>;
  onSwitchRole: (role: 'owner' | 'finder') => Promise<void>;
}) {
  const match = state.matches.find((m) => m.id === claim.matchId);
  const lost = state.reports.find((r) => r.id === match?.lostId);
  const found = state.reports.find((r) => r.id === match?.foundId);
  const recovery = state.recoveries.find((rec) => rec.claimId === claim.id);

  const isOwner = lost?.ownerId === state.user.id;
  const isFinder = found?.ownerId === state.user.id;
  const stageIdx = STATUS_STAGE[claim.status] ?? 2;

  const [answers, setAnswers] = useState<string[]>(() => claim.questions.map(() => ''));
  const [place, setPlace] = useState(
    claim.handoverPreference || found?.approximateArea.label || 'Main Library Security Desk'
  );
  const [codeInput, setCodeInput] = useState('');

  const nextDemoRole: 'owner' | 'finder' =
    claim.status === 'pending' || claim.status === 'handover' ? 'finder' : 'owner';

  const latestAttempt = claim.attemptSummary[claim.attemptSummary.length - 1];

  return (
    <article className="rc-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] pb-3">
        <div>
          <div className="text-xs font-bold rc-mono text-[#4C4940]">
            CLAIM {claim.id.slice(-6).toUpperCase()} · {lost?.caseNumber} ↔ {found?.caseNumber}
          </div>
          <h2 className="mt-0.5 text-2xl font-bold">{lost?.name || 'Item Recovery Case'}</h2>
        </div>
        <span
          className="border-2 border-[#161616] px-3 py-1 text-xs font-bold uppercase rc-mono"
          style={{
            backgroundColor:
              claim.status === 'recovered'
                ? '#C6FF38'
                : claim.status === 'rejected'
                  ? '#FF5722'
                  : '#FFD600',
            color: '#161616',
          }}
        >
          {claim.status}
        </span>
      </div>

      {/* 7-Step Chain of Custody Stepper */}
      <ol
        aria-label="Recovery workflow stages"
        className="grid grid-cols-1 gap-2 sm:grid-cols-7"
      >
        {CUSTODY_STEPS.map((label, idx) => {
          const done = idx <= stageIdx;
          const current = idx === stageIdx;
          return (
            <li
              key={label}
              aria-current={current ? 'step' : undefined}
              className={`border-t-4 pt-2 text-xs ${
                done ? 'border-[#1947FF] text-[#161616]' : 'border-[#C7BFA9] text-[#4C4940]'
              } ${current ? 'font-bold' : ''}`}
            >
              <span className="block rc-mono text-[10px]">0{idx + 1}</span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      {/* Stage 1: Owner Answering Questions */}
      {claim.status === 'questioning' && isOwner && (
        <div className="space-y-4">
          {state.demo && state.demoHints.length > 0 && (
            <details className="border-2 border-[#161616] bg-[#FFF8E7] p-3 text-sm">
              <summary className="cursor-pointer font-bold">
                Open synthetic owner&apos;s memory card (demo aid)
              </summary>
              <p className="mt-2 rc-mono text-xs text-[#161616]">
                Remembered clues: {state.demoHints.join(' · ')}
              </p>
            </details>
          )}

          <div className="flex items-center justify-between text-xs font-bold rc-mono">
            <span>PROTECTED OWNERSHIP QUESTIONS ({claim.questions.length})</span>
            <span>ATTEMPT {claim.attempts + 1} OF 3</span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onMutate(
                `claims/${encodeURIComponent(claim.id)}/answers`,
                { answers: answers.map((a) => a.trim()) },
                'Verification answers submitted for finder review.'
              );
            }}
            className="space-y-4"
          >
            {claim.questions.map((q, idx) => (
              <label key={q.id} className="block space-y-1.5 text-sm font-bold">
                <span>
                  Q{idx + 1}. {q.prompt}
                </span>
                <input
                  type="text"
                  required
                  maxLength={300}
                  autoComplete="off"
                  value={answers[idx] ?? ''}
                  onChange={(e) => {
                    const next = [...answers];
                    next[idx] = e.target.value;
                    setAnswers(next);
                  }}
                  placeholder="Provide specific detail only the owner would know"
                  className="rc-input"
                />
              </label>
            ))}
            <button type="submit" disabled={busy} className="rc-btn rc-btn-primary">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Submit Answers for Finder Review
            </button>
          </form>
        </div>
      )}

      {/* Stage 2: Finder Reviewing Answers */}
      {claim.status === 'pending' && isFinder && (
        <div className="space-y-4 border-2 border-[#161616] bg-[#FFF8E7] p-4">
          <div className="flex items-center gap-2 text-xs font-bold rc-mono text-[#161616]">
            <Lock className="h-4 w-4 text-[#B72D00]" aria-hidden="true" />
            PROTECTED FINDER EVIDENCE (VISIBLE ONLY TO FINDER)
          </div>
          <p className="border border-[#161616] bg-[#FFFFFF] p-3 text-sm font-bold">
            {claim.privateEvidence}
          </p>

          <div>
            <h3 className="text-sm font-bold rc-mono uppercase">Claimant Answers</h3>
            <ol className="mt-2 space-y-2">
              {(claim.answers || []).map((ans, idx) => (
                <li key={idx} className="border border-[#161616] bg-[#FFFFFF] p-2.5 text-sm">
                  <span className="rc-mono text-xs font-bold text-[#4C4940]">
                    Q{idx + 1}: {claim.questions[idx]?.prompt}
                  </span>
                  <div className="mt-1 font-bold">{ans}</div>
                </li>
              ))}
            </ol>
          </div>

          {latestAttempt?.aiAssessment && (
            <div className="border border-[#161616] bg-[#FFD600] p-3 text-xs">
              <div className="font-bold rc-mono uppercase">
                ADVISORY ASSESSMENT ({latestAttempt.aiAssessment.source.toUpperCase()}):{' '}
                {latestAttempt.aiAssessment.recommendation.replace('_', ' ')}
              </div>
              <p className="mt-1">{latestAttempt.aiAssessment.confidenceNote}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onMutate(
                  `claims/${encodeURIComponent(claim.id)}/approve`,
                  {},
                  'Ownership approved by finder. Owner can now arrange safe handover.'
                )
              }
              className="rc-btn rc-btn-lime"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Approve Ownership Claim
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onMutate(
                  `claims/${encodeURIComponent(claim.id)}/reject`,
                  {},
                  'Claim returned for clarification or declined.'
                )
              }
              className="rc-btn rc-btn-paper"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Reject / Request Retry
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Owner Arranges Safe Handover */}
      {claim.status === 'approved' && isOwner && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onMutate(
              `claims/${encodeURIComponent(claim.id)}/handover`,
              { place: place.trim() },
              'Handover scheduled and single-use 8-digit code generated.'
            );
          }}
          className="space-y-4 border-2 border-[#161616] bg-[#FFF8E7] p-4"
        >
          <h3 className="text-lg font-bold">Schedule Safe Public Handover</h3>
          <label className="block space-y-1.5 text-sm font-bold">
            <span>Staffed public meeting point *</span>
            <input
              type="text"
              required
              maxLength={160}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="rc-input"
            />
          </label>
          <button type="submit" disabled={busy} className="rc-btn rc-btn-primary">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Arrange Handover &amp; Mint 8-Digit Code
          </button>
        </form>
      )}

      {/* Stage 4: Handover In Progress */}
      {claim.status === 'handover' && (
        <div className="space-y-4 border-2 border-[#161616] bg-[#FFF8E7] p-4">
          <div className="text-sm">
            <strong>Public Handover Point:</strong> {claim.place}
            {claim.codeExpiresAt && (
              <span className="ml-2 text-xs rc-mono text-[#4C4940]">
                (Code expires {formatShortDate(claim.codeExpiresAt)})
              </span>
            )}
          </div>

          {isOwner && handoverReceipt?.claimId === claim.id && (
            <div className="border-2 border-[#161616] bg-[#FFD600] p-4">
              <div className="text-xs font-bold rc-mono">SINGLE-USE HANDOVER CODE (OWNER ONLY)</div>
              <div className="mt-1 text-3xl font-extrabold tracking-[0.22em] rc-mono">
                {handoverReceipt.code}
              </div>
              <p className="mt-1.5 text-xs font-semibold">
                Save this code and share it with the finder only in person when inspecting your
                item.
              </p>
            </div>
          )}

          {isFinder && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onMutate(
                  `claims/${encodeURIComponent(claim.id)}/recover`,
                  { code: codeInput.trim() },
                  'Single-use handover code verified! Item reunited and case closed.'
                );
              }}
              className="space-y-3"
            >
              <label className="block space-y-1.5 text-sm font-bold">
                <span>Enter 8-digit recovery code provided by the owner *</span>
                <input
                  type="text"
                  required
                  maxLength={16}
                  autoComplete="off"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g., 48291034"
                  className="rc-input rc-mono tracking-widest"
                />
              </label>
              <button type="submit" disabled={busy} className="rc-btn rc-btn-lime">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Verify Code &amp; Complete Recovery
              </button>
            </form>
          )}
        </div>
      )}

      {/* Stage 5: Rejected */}
      {claim.status === 'rejected' && (
        <div className="border-2 border-[#161616] bg-[#FF5722] p-4 text-sm font-bold text-[#161616]">
          The finder declined this claim after verification checks. The item was not released.
        </div>
      )}

      {/* Stage 6: Reunited Celebration (only after backend confirmation) */}
      <ReunitedBanner claim={claim} lost={lost} found={found} recovery={recovery} />

      {/* Waiting Notice & Demo Role Switch Shortcut */}
      {!['recovered', 'rejected'].includes(claim.status) &&
        ((claim.status === 'questioning' && !isOwner) ||
          (claim.status === 'pending' && !isFinder) ||
          (claim.status === 'approved' && !isOwner) ||
          (claim.status === 'handover' && !isFinder)) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-dashed border-[#161616] bg-[#FFFFFF] p-3.5 text-sm">
            <span>
              Awaiting action from the <strong>{nextDemoRole}</strong>.
            </span>
            {state.demo && state.role !== nextDemoRole && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSwitchRole(nextDemoRole)}
                className="rc-btn rc-btn-yellow text-xs"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Switch Demo Role to {nextDemoRole}
              </button>
            )}
          </div>
        )}
    </article>
  );
}
