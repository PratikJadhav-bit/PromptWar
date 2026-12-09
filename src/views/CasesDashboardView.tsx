import React from 'react';
import type { WorkspaceState } from '@shared/types';
import { formatShortDate } from '@/lib/api';
import {
  Activity,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  FolderOpen,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';

interface CasesDashboardViewProps {
  state: WorkspaceState;
  onNavigate: (route: string) => void;
  onInspectMatch: (matchId: string) => void;
}

const STAGE_PROGRESS: Record<string, number> = {
  report_created: 15,
  evidence_extracted: 30,
  candidates_identified: 45,
  matches_ranked: 60,
  notifications_sent: 72,
  ownership_verified: 82,
  finder_approval: 90,
  secure_handover: 95,
  case_resolved: 100,
};

export function CasesDashboardView({
  state,
  onNavigate,
  onInspectMatch,
}: CasesDashboardViewProps) {
  const myReports = state.reports.filter((r) => r.ownerId === state.user.id);
  const activeCases = myReports.filter((r) => r.status !== 'recovered');
  const recoveredCases = myReports.filter((r) => r.status === 'recovered');
  const openClaims = state.claims.filter((c) => c.status !== 'recovered' && c.status !== 'rejected');

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#161616] pb-5">
        <div>
          <span className="text-xs font-bold rc-mono text-[#4C4940]">
            PERSONAL INVESTIGATION DESK // {state.user.name.toUpperCase()}
          </span>
          <h1 className="mt-1 text-3xl font-bold sm:text-5xl">My Case Files</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('lost')}
            className="rc-btn rc-btn-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report Lost Item
          </button>
          <button
            type="button"
            onClick={() => onNavigate('found')}
            className="rc-btn rc-btn-paper"
          >
            Report Found Item
          </button>
        </div>
      </div>

      {/* Colorful Asymmetric Bento Metrics */}
      <section aria-label="Investigation summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="rc-card bg-[#FFD600] p-5 lg:col-span-3">
          <div className="flex items-center justify-between text-xs font-bold rc-mono">
            <span>ACTIVE INVESTIGATIONS</span>
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="mt-3 text-5xl font-bold">{activeCases.length}</div>
          <p className="mt-1 text-xs font-semibold">Open lost &amp; found cases</p>
        </div>

        <div className="rc-card bg-[#FFFFFF] p-5 lg:col-span-3">
          <div className="flex items-center justify-between text-xs font-bold rc-mono text-[#1947FF]">
            <span>POTENTIAL MATCHES</span>
            <Search className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="mt-3 text-5xl font-bold">{state.matches.length}</div>
          <button
            type="button"
            onClick={() => onNavigate('detective')}
            className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#1947FF] underline"
          >
            Inspect on Detective Wall <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rc-card bg-[#FFF8E7] p-5 lg:col-span-3">
          <div className="flex items-center justify-between text-xs font-bold rc-mono text-[#161616]">
            <span>VERIFICATION REQUESTS</span>
            <ShieldAlert className="h-4 w-4 text-[#B72D00]" aria-hidden="true" />
          </div>
          <div className="mt-3 text-5xl font-bold">{openClaims.length}</div>
          <button
            type="button"
            onClick={() => onNavigate('recovery')}
            className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#161616] underline"
          >
            Open Verification Center <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rc-card bg-[#C6FF38] p-5 lg:col-span-3">
          <div className="flex items-center justify-between text-xs font-bold rc-mono">
            <span>RECOVERED ITEMS</span>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="mt-3 text-5xl font-bold">{recoveredCases.length}</div>
          <p className="mt-1 text-xs font-semibold">Verified &amp; closed</p>
        </div>
      </section>

      {/* Case Files Grid */}
      <section aria-labelledby="cases-list-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="cases-list-heading" className="text-2xl font-bold">
            Active &amp; Archived Case Files
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-bold text-[#1947FF] underline"
          >
            Browse public index ({state.reports.length})
          </button>
        </div>

        {myReports.length === 0 ? (
          <div className="rc-card p-6">
            <h3 className="text-lg font-bold">No personal case files yet</h3>
            <p className="mt-1 text-sm text-[#4C4940]">
              File a lost or found report to generate an Item DNA profile and launch automatic
              matching.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {myReports.map((report) => {
              const relatedMatches = state.matches.filter(
                (m) => m.lostId === report.id || m.foundId === report.id
              );
              const bestMatch = [...relatedMatches].sort((a, b) => b.score - a.score)[0];
              const pct = STAGE_PROGRESS[report.workflowStage] ?? 20;

              return (
                <article
                  key={report.id}
                  className="rc-card flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="flex items-center justify-between border-b-2 border-[#161616] bg-[#FFF8E7] px-4 py-2.5 text-xs font-bold rc-mono">
                      <span className="flex items-center gap-2">
                        <span
                          className="border border-[#161616] px-1.5 py-0.5"
                          style={{
                            backgroundColor: report.type === 'lost' ? '#FF5722' : '#C6FF38',
                            color: '#161616',
                          }}
                        >
                          {report.type.toUpperCase()}
                        </span>
                        {report.caseNumber}
                      </span>
                      <span
                        className="border border-[#161616] px-1.5 py-0.5"
                        style={{
                          backgroundColor: report.status === 'recovered' ? '#C6FF38' : '#FFD600',
                        }}
                      >
                        {report.status.toUpperCase()}
                      </span>
                    </div>

                    {report.image ? (
                      <img
                        src={report.image}
                        alt={report.name}
                        className="h-40 w-full border-b-2 border-[#161616] bg-[#FFF8E7] object-contain"
                      />
                    ) : (
                      <div className="flex h-36 items-center justify-center border-b-2 border-[#161616] bg-[#FFF8E7] text-xs rc-mono text-[#4C4940]">
                        NO PHOTOGRAPH · TEXT DNA ONLY
                      </div>
                    )}

                    <div className="p-4">
                      <div className="text-xs font-bold rc-mono text-[#4C4940]">
                        {report.category}
                      </div>
                      <h3 className="mt-0.5 text-lg font-bold">{report.name}</h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-[#4C4940]">
                        {report.description}
                      </p>

                      <dl className="mt-3 space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold">Zone:</dt>
                          <dd className="text-right text-[#4C4940]">{report.approximateArea.label}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold">Logged:</dt>
                          <dd className="text-right text-[#4C4940]">{formatShortDate(report.date)}</dd>
                        </div>
                      </dl>

                      {/* Investigation Progress Bar */}
                      <div className="mt-4">
                        <div className="flex justify-between text-[11px] font-bold rc-mono">
                          <span>INVESTIGATION PROGRESS</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="mt-1 h-2.5 w-full border border-[#161616] bg-[#FFF8E7]">
                          <div className="h-full bg-[#1947FF]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t-2 border-[#161616] bg-[#FFF8E7] px-4 py-3">
                    <span className="text-xs font-bold rc-mono">
                      {relatedMatches.length} LEAD{relatedMatches.length === 1 ? '' : 'S'}
                    </span>
                    {bestMatch ? (
                      <button
                        type="button"
                        onClick={() => onInspectMatch(bestMatch.id)}
                        className="rc-btn rc-btn-yellow min-h-[36px] px-3 py-1.5 text-xs"
                      >
                        Inspect Top Lead ({bestMatch.score}%)
                      </button>
                    ) : (
                      <span className="text-xs text-[#4C4940]">Awaiting opposite-type leads</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Bento Split: Notifications + Agent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-label="Recent notifications" className="rc-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b-2 border-[#161616] pb-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Bell className="h-4 w-4 text-[#FF5722]" aria-hidden="true" />
              Notifications
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-bold text-[#1947FF] underline rc-mono"
            >
              VIEW ALL ({state.notifications.length})
            </button>
          </div>
          {state.notifications.length === 0 ? (
            <p className="mt-3 text-sm text-[#4C4940]">No alerts yet.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {state.notifications.slice(0, 4).map((n) => (
                <li key={n.id} className="border border-[#161616] bg-[#FFF8E7] p-3 text-sm">
                  <div className="font-bold">{n.title}</div>
                  <p className="mt-0.5 text-xs text-[#4C4940]">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Recent agent activity" className="rc-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b-2 border-[#161616] pb-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Activity className="h-4 w-4 text-[#1947FF]" aria-hidden="true" />
              Recent Agent Activity
            </h2>
            <span className="text-xs font-bold rc-mono text-[#4C4940]">ORCHESTRATOR LOG</span>
          </div>
          {state.events.length === 0 ? (
            <p className="mt-3 text-sm text-[#4C4940]">Agent steps will appear here.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {state.events.slice(0, 5).map((evt) => (
                <li
                  key={evt.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C7BFA9] pb-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="border border-[#161616] bg-[#FFD600] px-1.5 py-0.5 text-[11px] font-bold rc-mono">
                      {evt.agent}
                    </span>
                    <span>{evt.message}</span>
                  </div>
                  <span className="text-[11px] text-[#4C4940] rc-mono">
                    {formatShortDate(evt.createdAt)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
