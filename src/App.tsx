import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkspaceState } from '@shared/types';
import { apiRequest } from '@/lib/api';
import { useScrollProgress } from '@/hooks/useScrollEffects';
import { BrandMark } from '@/components/BrandMark';
import { DetectiveWall } from '@/components/DetectiveWall';
import { LandingView } from '@/views/LandingView';
import { CasesDashboardView } from '@/views/CasesDashboardView';
import { ReportFormView } from '@/views/ReportFormView';
import { ExploreView } from '@/views/ExploreView';
import { VerificationRecoveryView } from '@/views/VerificationRecoveryView';
import { NotificationsView } from '@/views/NotificationsView';
import { SettingsView } from '@/views/SettingsView';
import {
  ArrowRightLeft,
  Bell,
  Compass,
  FolderOpen,
  Menu,
  Play,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  X,
} from 'lucide-react';

type AppRoute =
  | 'home'
  | 'demo'
  | 'cases'
  | 'lost'
  | 'found'
  | 'explore'
  | 'detective'
  | 'recovery'
  | 'notifications'
  | 'settings';

const WORKSPACE_ROUTES = new Set<AppRoute>([
  'demo',
  'cases',
  'lost',
  'found',
  'explore',
  'detective',
  'recovery',
  'notifications',
  'settings',
]);

function readHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  if (WORKSPACE_ROUTES.has(raw as AppRoute)) return raw as AppRoute;
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => readHashRoute());
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [quickSeed, setQuickSeed] = useState('');
  const [handoverReceipt, setHandoverReceipt] = useState<{ claimId: string; code: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const scrollProgress = useScrollProgress();

  const navigate = useCallback((target: string) => {
    setMobileMenuOpen(false);
    const nextHash = target === 'home' ? '' : `#${target}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(target as AppRoute);
    }
    window.scrollTo({ top: 0 });
  }, []);

  const handleQuickReport = useCallback(
    (mode: 'lost' | 'found', initialQuery: string) => {
      setQuickSeed(initialQuery);
      navigate(mode);
    },
    [navigate]
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readHashRoute());
      setMobileMenuOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const ensureWorkspaceSession = useCallback(async (forceDemo?: boolean) => {
    setLoading(true);
    try {
      if (forceDemo !== undefined) {
        const next = await apiRequest<WorkspaceState>('session', { demo: forceDemo });
        setState(next);
        setHandoverReceipt(null);
        return next;
      }
      try {
        const existing = await apiRequest<WorkspaceState>('state');
        setState(existing);
        return existing;
      } catch {
        const created = await apiRequest<WorkspaceState>('session', { demo: false });
        setState(created);
        return created;
      }
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message });
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (WORKSPACE_ROUTES.has(route) && route !== 'demo' && !state) {
      void ensureWorkspaceSession();
    }
    if (mainRef.current) {
      mainRef.current.focus({ preventScroll: true });
    }
  }, [route, state, ensureWorkspaceSession]);

  const handleStartDemo = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (state?.demo) {
        navigate('detective');
        return;
      }
      const next = await apiRequest<WorkspaceState>('session', { demo: true });
      setState(next);
      setHandoverReceipt(null);
      setNotice({
        kind: 'info',
        text: 'Isolated campus demo ready: 1 lost backpack, 1 matching found backpack, and 1 decoy.',
      });
      navigate('detective');
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchRole = async (role: 'owner' | 'finder') => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await apiRequest<WorkspaceState>('role', { role });
      setState(next);
      setNotice({ kind: 'info', text: `Switched isolated demo perspective to ${role.toUpperCase()}.` });
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleMutate = async (
    endpoint: string,
    body: unknown,
    successNotice: string,
    goRoute?: string
  ): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setNotice(null);
    try {
      const idempotencyKey =
        endpoint === 'reports' || endpoint === 'claims'
          ? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
          : undefined;
      const res = await apiRequest<WorkspaceState & { code?: string }>(endpoint, body, {
        idempotencyKey,
      });
      setState(res);
      if (res.code) {
        const claimId = endpoint.split('/')[1] || '';
        setHandoverReceipt({ claimId, code: res.code });
      }
      setNotice({ kind: 'info', text: successNotice });
      if (goRoute) navigate(goRoute);
      return true;
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const unreadNotifs = state?.notifications.filter((n) => !n.read).length ?? 0;

  const navItems: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'cases', label: 'My Cases', icon: <FolderOpen className="h-4 w-4" aria-hidden="true" /> },
    { id: 'explore', label: 'Explore', icon: <Compass className="h-4 w-4" aria-hidden="true" /> },
    { id: 'detective', label: 'AI Detective', icon: <Search className="h-4 w-4" aria-hidden="true" /> },
    { id: 'recovery', label: 'Verification', icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" /> },
    {
      id: 'notifications',
      label: unreadNotifs > 0 ? `Inbox (${unreadNotifs})` : 'Inbox',
      icon: <Bell className="h-4 w-4" aria-hidden="true" />,
    },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8E7] text-[#161616]">
      <a href="#main-content" className="rc-skip-link">
        Skip to main content
      </a>

      {/* Scroll-Driven Progress Hairline */}
      <div
        aria-hidden="true"
        className="no-print fixed top-0 left-0 right-0 z-50 h-1 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#1947FF] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Modern Sticky Editorial Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[#161616]/15 bg-[#FFF8E7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#161616] no-underline"
          >
            <BrandMark size={36} />
            <span className="font-bold text-xl">
              reclaim<span className="text-[#1947FF]">AI</span>
            </span>
          </a>

          {/* Pill Navigation Bar */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-[#161616]/15 bg-[#FFFFFF]/80 p-1 shadow-sm"
          >
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition-all ${
                    active
                      ? 'bg-[#FFD600] text-[#161616] shadow-[0_2px_0_#161616] border border-[#161616]'
                      : 'text-[#161616] hover:bg-[#FFF8E7]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('lost')}
              className="rc-btn rc-btn-primary min-h-[38px] px-4 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Report Item
            </button>
          </div>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden rounded-full border-2 border-[#161616] bg-[#FFD600] p-2"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-[#161616]/20 bg-[#FFFFFF] px-4 py-3 lg:hidden space-y-2"
          >
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={route === item.id ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-xl border-2 border-[#161616] px-3 py-2 text-sm font-bold ${
                    route === item.id ? 'bg-[#FFD600]' : 'bg-[#FFF8E7]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => navigate('lost')} className="rc-btn rc-btn-primary text-xs">
                Report Lost
              </button>
              <button type="button" onClick={() => navigate('found')} className="rc-btn rc-btn-paper text-xs">
                Report Found
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        {route === 'home' ? (
          <LandingView
            onNavigate={navigate}
            onQuickReport={handleQuickReport}
            onStartDemo={handleStartDemo}
            busy={busy}
          />
        ) : (
          <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8 sm:py-8 space-y-6">
            {state && (
              <div className="no-print rc-card flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rc-pill"
                    style={{ backgroundColor: state.demo ? '#FFD600' : '#C6FF38' }}
                  >
                    {state.demo ? 'SYNTHETIC DEMO SESSION' : 'WORKSPACE SESSION'}
                  </span>
                  <span className="font-bold">
                    {state.demo ? `Active Role: ${state.role.toUpperCase()}` : state.user.name}
                  </span>
                  <span className="text-[#524E44] rc-mono">
                    · AI: {state.integrations.geminiConfigured ? state.integrations.geminiModel : 'Local/Synthetic'}
                  </span>
                </div>

                {state.demo ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSwitchRole(state.role === 'owner' ? 'finder' : 'owner')}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#161616] bg-[#FFD600] px-3 py-1 font-bold rc-mono hover:bg-[#C6FF38] transition-colors"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Switch to {state.role === 'owner' ? 'Finder' : 'Owner'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartDemo}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#161616] bg-[#FFD600] px-3 py-1 font-bold rc-mono"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    Launch 90s Demo
                  </button>
                )}
              </div>
            )}

            {notice && (
              <div
                role={notice.kind === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`no-print flex items-center justify-between gap-4 rounded-2xl border-2 border-[#161616] px-4 py-3 text-sm font-bold shadow-sm ${
                  notice.kind === 'error' ? 'bg-[#FF5722] text-[#161616]' : 'bg-[#C6FF38] text-[#161616]'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss notification banner"
                  className="rounded-full border border-[#161616] bg-[#FFFFFF] px-2.5 py-0.5 text-xs text-[#161616]"
                >
                  Dismiss
                </button>
              </div>
            )}

            {route === 'demo' && (
              <section className="rc-card-crisp grid grid-cols-1 overflow-hidden lg:grid-cols-12">
                <div className="p-6 sm:p-8 lg:col-span-7 space-y-4">
                  <span className="rc-pill bg-[#FFD600] text-[#161616]">
                    ISOLATED CAMPUS SCENARIO · ~90 SECONDS
                  </span>
                  <h1 className="text-3xl font-bold sm:text-5xl">Experience the AI Detective</h1>
                  <p className="text-base text-[#524E44]">
                    Launch a private synthetic scenario with a lost commuter backpack, a matching
                    found backpack, and a similar-looking decoy hiking pack. Inspect Item DNA,
                    Recovery Radar, verify ownership as the owner, switch to the finder to approve,
                    and complete the return with a single-use 8-digit code.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartDemo}
                    className="rc-btn rc-btn-primary text-base"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {state?.demo ? 'Continue Demo Investigation' : 'Start Isolated Demo'}
                  </button>
                </div>
                <div className="border-t-2 border-[#161616] bg-[#FFD600] p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l-2">
                  <div className="text-xs font-bold rc-mono">60–90 SECOND WALKTHROUGH</div>
                  <ol className="mt-4 space-y-2.5 text-sm font-bold">
                    <li>01. Inspect 95/100 match vs decoy on Detective Wall</li>
                    <li>02. Open Item DNA &amp; Recovery Radar</li>
                    <li>03. Answer protected ownership questions</li>
                    <li>04. Switch role to Finder &amp; approve claim</li>
                    <li>05. Mint 8-digit code &amp; confirm recovery</li>
                  </ol>
                </div>
              </section>
            )}

            {loading && !state && (
              <div role="status" className="rc-card p-6 font-bold rc-mono text-sm">
                Opening RECLAIM AI investigation workspace...
              </div>
            )}

            {state && route === 'cases' && (
              <CasesDashboardView
                state={state}
                onNavigate={navigate}
                onInspectMatch={(id) => {
                  setSelectedMatchId(id);
                  navigate('detective');
                }}
              />
            )}

            {state && (route === 'lost' || route === 'found') && (
              <ReportFormView
                mode={route}
                initialQuery={quickSeed}
                busy={busy}
                onSubmitReport={async (payload) => {
                  const ok = await handleMutate(
                    'reports',
                    payload,
                    'Report filed! Autonomous agents completed evidence extraction and candidate matching.',
                    'detective'
                  );
                  if (ok) setQuickSeed('');
                  return ok;
                }}
              />
            )}

            {state && route === 'explore' && (
              <ExploreView
                state={state}
                onNavigate={navigate}
                onInspectMatch={(id) => {
                  setSelectedMatchId(id);
                  navigate('detective');
                }}
              />
            )}

            {state && route === 'detective' && (
              <div className="space-y-4">
                <div className="border-b border-[#161616]/20 pb-4">
                  <span className="text-xs font-bold rc-mono text-[#524E44]">
                    AI DETECTIVE CENTER // EVIDENCE WALL, ITEM DNA &amp; RECOVERY RADAR
                  </span>
                  <h1 className="mt-1 text-3xl font-bold sm:text-5xl">The Live Detective Wall</h1>
                </div>
                <DetectiveWall
                  reports={state.reports}
                  matches={state.matches}
                  claims={state.claims}
                  events={state.events}
                  integrations={state.integrations}
                  userId={state.user.id}
                  selectedMatchId={selectedMatchId}
                  onSelectMatch={setSelectedMatchId}
                  onOpenClaim={(matchId) =>
                    void handleMutate(
                      'claims',
                      { matchId },
                      'Ownership verification opened with protected questions.',
                      'recovery'
                    )
                  }
                  onOpenRecovery={() => navigate('recovery')}
                  onStartDemo={handleStartDemo}
                  busy={busy}
                />
              </div>
            )}

            {state && route === 'recovery' && (
              <VerificationRecoveryView
                state={state}
                handoverReceipt={handoverReceipt}
                busy={busy}
                onMutate={(endpoint, body, msg) => handleMutate(endpoint, body, msg)}
                onSwitchRole={handleSwitchRole}
                onNavigate={navigate}
              />
            )}

            {state && route === 'notifications' && (
              <NotificationsView
                state={state}
                busy={busy}
                onMarkAllRead={async () => {
                  await handleMutate('notifications/read', {}, 'All notifications marked as read.');
                }}
                onNavigate={navigate}
              />
            )}

            {state && route === 'settings' && (
              <SettingsView
                state={state}
                busy={busy}
                onSaveSettings={async (payload) => {
                  await handleMutate('settings', payload, 'Workspace preferences saved.');
                }}
                onSignOut={async () => {
                  await apiRequest('logout', {});
                  setState(null);
                  setHandoverReceipt(null);
                  setNotice({ kind: 'info', text: 'Signed out and cleared workspace session.' });
                  navigate('home');
                }}
              />
            )}
          </div>
        )}
      </main>

      <footer className="no-print border-t-2 border-[#161616] bg-[#161616] py-7 text-[#FFF8E7]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 text-xs sm:px-8">
          <div className="flex items-center gap-2 font-bold">
            <span className="rounded-full bg-[#FFD600] px-2.5 py-0.5 text-[#161616] rc-mono">
              RECLAIM AI
            </span>
            <span>DIGITAL LOST &amp; FOUND DETECTIVE AGENCY</span>
          </div>
          <span className="rc-mono text-[#FFF8E7]/80">
            PROMPTWARS × NIAT AURORA · PRIVACY-FIRST RECOVERY
          </span>
        </div>
      </footer>
    </div>
  );
}
