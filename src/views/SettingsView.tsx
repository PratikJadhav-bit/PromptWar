import React, { useState } from 'react';
import type { WorkspaceState } from '@shared/types';
import { Cloud, LogOut, Save, Shield } from 'lucide-react';

interface SettingsViewProps {
  state: WorkspaceState;
  busy?: boolean;
  onSaveSettings: (payload: {
    name: string;
    notifications: boolean;
    privacyShareCoords: boolean;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  state,
  busy,
  onSaveSettings,
  onSignOut,
}: SettingsViewProps) {
  const [name, setName] = useState(state.settings.name || state.user.name);
  const [notifications, setNotifications] = useState(state.settings.notifications);
  const [privacyShareCoords, setPrivacyShareCoords] = useState(state.settings.privacyShareCoords);

  const integrationRows = [
    {
      service: 'Google Gemini (@google/genai)',
      status: state.integrations.geminiConfigured
        ? `Live (${state.integrations.geminiModel})`
        : 'Fallback mode (GEMINI_API_KEY not set)',
      live: state.integrations.geminiConfigured,
    },
    {
      service: 'Cloud Firestore Persistence',
      status:
        state.integrations.store === 'firestore'
          ? 'Live Cloud Firestore'
          : 'Local encrypted-permission JSON store (demo/dev)',
      live: state.integrations.store === 'firestore',
    },
    {
      service: 'Firebase Authentication',
      status: state.integrations.firebaseAuthConfigured
        ? 'Configured (ID token verification ready)'
        : 'Local / Isolated session mode',
      live: state.integrations.firebaseAuthConfigured,
    },
    {
      service: 'Google Maps Platform',
      status: state.integrations.googleMapsConfigured
        ? 'Live Static Zone Maps active'
        : 'Schematic Haversine Radar (clearly labeled fallback)',
      live: state.integrations.googleMapsConfigured,
    },
    {
      service: 'Google Cloud Storage',
      status: state.integrations.gcsConfigured
        ? 'Live private bucket configured'
        : 'Inline sanitized JPEG storage',
      live: state.integrations.gcsConfigured,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b-2 border-[#161616] pb-4">
        <span className="text-xs font-bold rc-mono text-[#4C4940]">
          WORKSPACE PREFERENCES &amp; INTEGRATIONS
        </span>
        <h1 className="mt-1 text-3xl font-bold sm:text-5xl">Settings</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveSettings({
              name: name.trim(),
              notifications,
              privacyShareCoords,
            });
          }}
          className="rc-card p-6 space-y-5 lg:col-span-6"
        >
          <h2 className="text-xl font-bold">Profile &amp; Privacy Controls</h2>

          <label className="block space-y-1.5 text-sm font-bold">
            <span>Display name</span>
            <input
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rc-input"
            />
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#161616]/20 bg-[#FFF8E7] p-3.5 text-sm">
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1947FF]"
            />
            <span>
              <strong>In-app investigation notifications</strong>
              <span className="block text-xs text-[#524E44]">
                Receive alerts when candidate matches, verification claims, or recovery codes update.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#161616]/20 bg-[#FFF8E7] p-3.5 text-sm">
            <input
              type="checkbox"
              checked={privacyShareCoords}
              onChange={(e) => setPrivacyShareCoords(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1947FF]"
            />
            <span>
              <strong>Quantize location coordinates (~500m grid)</strong>
              <span className="block text-xs text-[#4C4940]">
                Always hide exact coordinates on public Explore listings and Recovery Radar.
              </span>
            </span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" disabled={busy} className="rc-btn rc-btn-primary">
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Preferences
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onSignOut}
              className="rc-btn rc-btn-paper"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out &amp; Clear Session
            </button>
          </div>
        </form>

        <section
          aria-label="Google Cloud and AI integration transparency"
          className="rc-card p-6 space-y-4 lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-[#1947FF]" aria-hidden="true" />
            <h2 className="text-xl font-bold">Google Services Status</h2>
          </div>
          <p className="text-xs text-[#4C4940]">
            RECLAIM AI transparently reports which Google Cloud / Gemini services are active vs.
            running via isolated local adapters.
          </p>
          <ul className="space-y-2.5">
            {integrationRows.map((row) => (
              <li
                key={row.service}
                className="flex flex-wrap items-center justify-between gap-2 border border-[#161616] bg-[#FFF8E7] p-3 text-xs"
              >
                <span className="font-bold">{row.service}</span>
                <span
                  className="border border-[#161616] px-2 py-0.5 font-bold rc-mono"
                  style={{ backgroundColor: row.live ? '#C6FF38' : '#FFFFFF' }}
                >
                  {row.status}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-start gap-2 border-t-2 border-[#161616] pt-3 text-xs text-[#4C4940]">
            <Shield className="h-4 w-4 shrink-0 text-[#161616]" aria-hidden="true" />
            <span>
              Session mode: <strong className="rc-mono">{state.demo ? 'ISOLATED SYNTHETIC DEMO' : state.user.authProvider.toUpperCase()}</strong>.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
