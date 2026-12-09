import React, { useState } from 'react';
import type {
  AgentEvent,
  ClaimRecord,
  IntegrationStatus,
  MatchRecord,
  PublicClaim,
  PublicReport,
} from '@shared/types';
import { formatShortDate } from '@/lib/api';
import { ItemDnaCard } from './ItemDnaCard';
import { RecoveryRadar } from './RecoveryRadar';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Compass,
  Fingerprint,
  HelpCircle,
  List,
  Maximize2,
  Minimize2,
  ShieldCheck,
} from 'lucide-react';

interface DetectiveWallProps {
  reports: PublicReport[];
  matches: MatchRecord[];
  claims: PublicClaim[];
  events: AgentEvent[];
  integrations: IntegrationStatus;
  userId: string;
  selectedMatchId: string;
  onSelectMatch: (id: string) => void;
  onOpenClaim: (matchId: string) => void;
  onOpenRecovery: () => void;
  onStartDemo: () => void;
  busy?: boolean;
}

export function DetectiveWall({
  reports,
  matches,
  claims,
  events,
  integrations,
  userId,
  selectedMatchId,
  onSelectMatch,
  onOpenClaim,
  onOpenRecovery,
  onStartDemo,
  busy,
}: DetectiveWallProps) {
  const [selectedNodeKey, setSelectedNodeKey] = useState<string>('visual');
  const [focusedZoom, setFocusedZoom] = useState(false);
  const [linearMode, setLinearMode] = useState(false);
  const [subPanel, setSubPanel] = useState<'evidence' | 'dna' | 'radar'>('evidence');

  const sortedMatches = [...matches].sort((a, b) => b.score - a.score);
  const activeMatch =
    sortedMatches.find((m) => m.id === selectedMatchId) ?? sortedMatches[0];

  if (!activeMatch) {
    return (
      <div className="rc-card p-6 sm:p-8">
        <span className="inline-block border border-[#161616] bg-[#FFD600] px-2.5 py-0.5 text-xs font-bold rc-mono">
          DETECTIVE WALL // STANDBY
        </span>
        <h2 className="mt-3 text-2xl font-bold sm:text-3xl">No investigation leads yet</h2>
        <p className="mt-2 max-w-[56ch] text-sm text-[#4C4940]">
          Submit a lost or found report to trigger autonomous Vision, Context, and Matching agents,
          or open the isolated campus demo to inspect a live 3-item investigation.
        </p>
        <div className="mt-5">
          <button
            type="button"
            disabled={busy}
            onClick={onStartDemo}
            className="rc-btn rc-btn-yellow"
          >
            Experience the AI Detective (~90s Demo)
          </button>
        </div>
      </div>
    );
  }

  const lost = reports.find((r) => r.id === activeMatch.lostId);
  const found = reports.find((r) => r.id === activeMatch.foundId);
  const existingClaim = claims.find((c) => c.matchId === activeMatch.id);
  const activeNode =
    activeMatch.evidence.find((n) => n.key === selectedNodeKey) ?? activeMatch.evidence[0];
  const isOwner = lost?.ownerId === userId;

  const badgeBg =
    activeMatch.score >= 85
      ? '#C6FF38'
      : activeMatch.score >= 65
        ? '#FFD600'
        : '#FFFFFF';

  const relevantEvents = events.filter(
    (e) => e.reportId === activeMatch.lostId || e.reportId === activeMatch.foundId
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Ranked Leads Sidebar */}
        <aside aria-label="Ranked candidate leads" className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between border-b-2 border-[#161616] pb-2">
            <h2 className="text-lg font-bold">Ranked Leads ({sortedMatches.length})</h2>
            <span className="text-[11px] font-bold rc-mono text-[#4C4940]">HEURISTIC RANK</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            {sortedMatches.map((lead, idx) => {
              const leadLost = reports.find((r) => r.id === lead.lostId);
              const leadFound = reports.find((r) => r.id === lead.foundId);
              const selected = lead.id === activeMatch.id;
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => onSelectMatch(lead.id)}
                  aria-pressed={selected}
                  className={`w-full text-left border-2 border-[#161616] p-3.5 transition-all ${
                    selected
                      ? 'bg-[#FFD600] shadow-[4px_4px_0_#161616]'
                      : 'bg-[#FFFFFF] hover:bg-[#FFF8E7]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold rc-mono">
                    <span>LEAD {String(idx + 1).padStart(2, '0')}</span>
                    <span className="border border-[#161616] bg-[#FFFFFF] px-1.5 py-0.5">
                      {lead.score} PTS · {lead.coverage}% COV
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-sm text-[#161616]">
                    {leadFound?.name || 'Found item'} ↔ {leadLost?.name || 'Lost item'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4C4940]">{lead.label}</p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Interactive Evidence Board */}
        <section
          aria-label="Interactive detective evidence wall"
          className={`rc-card rc-evidence-board p-4 sm:p-6 lg:col-span-8 ${
            focusedZoom ? 'ring-4 ring-[#1947FF]' : ''
          }`}
        >
          {/* Board Header & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="border-2 border-[#161616] bg-[#FFD600] px-2.5 py-0.5 text-xs font-bold rc-mono">
                DETECTIVE EVIDENCE WALL
              </span>
              <span className="text-xs font-bold rc-mono">
                {lost?.caseNumber || 'LST'} ↔ {found?.caseNumber || 'FND'}
              </span>
              <span className="border border-[#161616] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-bold rc-mono">
                MODE: {activeMatch.mode.toUpperCase()}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLinearMode((v) => !v)}
                aria-pressed={linearMode}
                className="border border-[#161616] bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold rc-mono inline-flex items-center gap-1"
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                {linearMode ? 'BOARD VIEW' : 'TEXT VIEW'}
              </button>
              <button
                type="button"
                onClick={() => setFocusedZoom((v) => !v)}
                aria-pressed={focusedZoom}
                className="border border-[#161616] bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold rc-mono inline-flex items-center gap-1"
              >
                {focusedZoom ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {focusedZoom ? 'NORMAL' : 'FOCUS'}
              </button>
            </div>
          </div>

          {/* Sub-navigation: Evidence Board | Item DNA | Recovery Radar */}
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Investigation views">
            {[
              { id: 'evidence', label: 'Evidence Threads', icon: Activity },
              { id: 'dna', label: 'Item DNA Comparison', icon: Fingerprint },
              { id: 'radar', label: 'Recovery Radar', icon: Compass },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = subPanel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubPanel(tab.id as typeof subPanel)}
                  className={`inline-flex items-center gap-1.5 border-2 border-[#161616] px-3 py-1.5 text-xs font-bold rc-mono ${
                    active ? 'bg-[#1947FF] text-[#FFFFFF]' : 'bg-[#FFFFFF] text-[#161616]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {subPanel === 'dna' && (
            <div className="mt-5 space-y-4">
              <ItemDnaCard
                dna={lost?.itemDna ?? null}
                source={lost?.attributeSource ?? 'none'}
                caseNumber={lost?.caseNumber || 'LOST'}
              />
              <ItemDnaCard
                dna={found?.itemDna ?? null}
                source={found?.attributeSource ?? 'none'}
                caseNumber={found?.caseNumber || 'FOUND'}
              />
            </div>
          )}

          {subPanel === 'radar' && (
            <div className="mt-5">
              <RecoveryRadar
                lost={lost}
                found={found}
                match={activeMatch}
                integrations={integrations}
              />
            </div>
          )}

          {subPanel === 'evidence' && (
            <>
              {/* Pinned Lost & Found Pair with Animated SVG Thread */}
              <div className="relative my-5 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-10">
                <svg
                  viewBox="0 0 200 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none hidden md:block absolute left-1/4 top-1/2 -translate-y-1/2 w-1/2 h-14 z-10"
                >
                  <path
                    d="M6 22 Q100 58 194 18"
                    fill="none"
                    stroke="#FF5722"
                    strokeWidth="3"
                    className="rc-thread-animate"
                  />
                  <circle cx="6" cy="22" r="5" fill="#FF5722" stroke="#161616" strokeWidth="2" />
                  <circle cx="194" cy="18" r="5" fill="#1947FF" stroke="#161616" strokeWidth="2" />
                </svg>

                {[
                  { report: lost, tag: 'LOST ITEM', tagColor: '#FF5722' },
                  { report: found, tag: 'FOUND ITEM', tagColor: '#C6FF38' },
                ].map((slot) => (
                  <article
                    key={slot.tag}
                    className="border-2 border-[#161616] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0_#161616]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className="border border-[#161616] px-2 py-0.5 text-[11px] font-bold rc-mono"
                        style={{
                          backgroundColor: slot.tagColor,
                          color: '#161616',
                        }}
                      >
                        {slot.tag}
                      </span>
                      <span className="text-[11px] font-bold rc-mono">{slot.report?.caseNumber}</span>
                    </div>
                    {slot.report?.image ? (
                      <img
                        src={slot.report.image}
                        alt={`${slot.report.name} photograph`}
                        className="h-32 w-full border border-[#161616] bg-[#FFF8E7] object-contain"
                      />
                    ) : (
                      <div className="flex h-32 items-center justify-center border border-dashed border-[#161616] bg-[#FFF8E7] text-xs rc-mono text-[#4C4940]">
                        No photo attached
                      </div>
                    )}
                    <h3 className="mt-2.5 text-base font-bold">{slot.report?.name}</h3>
                    <p className="mt-1 text-xs text-[#4C4940]">
                      {slot.report?.approximateArea.label} · {formatShortDate(slot.report?.date)}
                    </p>
                  </article>
                ))}
              </div>

              {/* Separate Match Score & Evidence Coverage Banner */}
              <div className="grid grid-cols-1 gap-3 border-2 border-[#161616] bg-[#161616] p-4 text-[#FFF8E7] sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-4 flex items-baseline gap-2">
                  <span
                    className="border-2 border-[#FFF8E7] px-2.5 py-1 text-3xl font-bold rc-mono"
                    style={{ backgroundColor: badgeBg, color: '#161616' }}
                  >
                    {activeMatch.score}
                  </span>
                  <div>
                    <div className="text-xs font-bold rc-mono text-[#FFD600]">MATCH SCORE / 100</div>
                    <div className="text-sm font-bold">{activeMatch.label}</div>
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <div className="flex justify-between text-xs rc-mono mb-1">
                    <span>EVIDENCE COVERAGE</span>
                    <span>{activeMatch.coverage}%</span>
                  </div>
                  <div className="h-3 w-full border border-[#FFF8E7] bg-[#2D2D2D]">
                    <div
                      className="h-full bg-[#C6FF38]"
                      style={{ width: `${activeMatch.coverage}%` }}
                    />
                  </div>
                </div>
                <div className="sm:col-span-4 text-xs text-[#FFF8E7]/85">
                  Weighted heuristic score, never proof of ownership. Missing signals stay 0 without
                  inflation.
                </div>
              </div>
            </>
          )}

          {subPanel === 'evidence' && (
            <div className="mt-5 space-y-4">
              {linearMode ? (
                /* Accessible Linear Text Representation */
                <div className="border-2 border-[#161616] bg-[#FFFFFF] p-4">
                  <h3 className="text-base font-bold">Linear Accessible Evidence Summary</h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {activeMatch.evidence.map((node) => (
                      <li key={node.key} className="border-b border-[#C7BFA9] pb-2">
                        <strong>
                          {node.label} (Weight {node.weight}%):{' '}
                        </strong>
                        {node.available ? `${node.score}/100` : 'Unavailable'} — {node.explanation}
                        {node.similarities.length > 0 && (
                          <span> Shared signals: {node.similarities.join(', ')}.</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                /* Interactive Selectable Evidence Nodes (Vertical timeline on mobile, grid on desktop) */
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                    {activeMatch.evidence.map((node) => {
                      const isSel = node.key === activeNode?.key;
                      return (
                        <button
                          key={node.key}
                          type="button"
                          onClick={() => setSelectedNodeKey(node.key)}
                          aria-pressed={isSel}
                          className={`border-2 border-[#161616] p-3 text-left transition-all ${
                            isSel
                              ? 'bg-[#FFD600] shadow-[3px_3px_0_#1947FF]'
                              : 'bg-[#FFFFFF] hover:bg-[#FFF8E7]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold rc-mono">
                            <span>WT {node.weight}%</span>
                            <span
                              className={`h-2.5 w-2.5 rounded-full border border-[#161616] ${
                                !node.available
                                  ? 'bg-[#FFFFFF]'
                                  : node.score >= 70
                                    ? 'bg-[#C6FF38]'
                                    : 'bg-[#FF5722]'
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                          <div className="mt-1 text-xs font-bold leading-snug">{node.label}</div>
                          <div className="mt-1 text-lg font-bold rc-mono">
                            {node.available ? `${node.score}%` : 'N/A'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Node Inspector */}
                  {activeNode && (
                    <div
                      className="border-2 border-[#161616] bg-[#FFFFFF] p-4 shadow-[3px_3px_0_#161616]"
                      aria-live="polite"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold">
                          Evidence Pin: {activeNode.label} ({activeNode.weight}% weight)
                        </h3>
                        <span className="border border-[#161616] bg-[#FFF8E7] px-2 py-0.5 text-xs font-bold rc-mono">
                          {activeNode.available ? `SCORE ${activeNode.score}/100` : 'MISSING SIGNAL'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#4C4940]">{activeNode.explanation}</p>
                      {activeNode.similarities.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold rc-mono">SIMILARITIES:</span>
                          {activeNode.similarities.map((token) => (
                            <span
                              key={token}
                              className="border border-[#161616] bg-[#C6FF38] px-2 py-0.5 text-xs font-bold rc-mono"
                            >
                              {token}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Contradictions & Missing Evidence */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border-2 border-[#161616] bg-[#FFFFFF] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold rc-mono text-[#161616]">
                    <AlertTriangle className="h-4 w-4 text-[#B72D00]" aria-hidden="true" />
                    CONTRADICTIONS ({activeMatch.contradictions.length})
                  </div>
                  <p className="mt-1.5 text-sm text-[#161616]">
                    {activeMatch.contradictions.length
                      ? activeMatch.contradictions.join(' · ')
                      : 'No direct contradictions detected.'}
                  </p>
                </div>
                <div className="border-2 border-[#161616] bg-[#FFFFFF] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold rc-mono text-[#1947FF]">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    MISSING EVIDENCE ({activeMatch.missing.length})
                  </div>
                  <p className="mt-1.5 text-sm text-[#161616]">
                    {activeMatch.missing.length
                      ? activeMatch.missing.join(' · ')
                      : 'All 5 evidence channels provided signals.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#161616] pt-4">
            {existingClaim ? (
              <button
                type="button"
                onClick={onOpenRecovery}
                className="rc-btn rc-btn-lime"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Open Recovery &amp; Verification ({existingClaim.status})
              </button>
            ) : isOwner ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpenClaim(activeMatch.id)}
                className="rc-btn rc-btn-primary"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Start Ownership Verification
              </button>
            ) : (
              <p className="text-sm font-semibold text-[#4C4940]">
                Only the owner who reported the lost item can initiate an ownership claim.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Agent Investigation Timeline */}
      <section aria-label="Agent activity timeline" className="rc-card p-4 sm:p-5">
        <h3 className="text-base font-bold">Agent Investigation Log</h3>
        {relevantEvents.length > 0 ? (
          <ol className="mt-3 space-y-2">
            {relevantEvents.slice(0, 8).map((evt) => (
              <li
                key={evt.id}
                className="flex flex-col gap-1 border-t border-[#C7BFA9] pt-2 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span className="border border-[#161616] bg-[#FFD600] px-2 py-0.5 text-[11px] font-bold rc-mono">
                    {evt.agent.toUpperCase()}
                  </span>
                  <span>{evt.message}</span>
                </div>
                <span className="text-xs text-[#4C4940] rc-mono shrink-0">
                  {formatShortDate(evt.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-[#4C4940]">Agent events appear here after investigation.</p>
        )}
      </section>
    </div>
  );
}
