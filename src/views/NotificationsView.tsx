import React from 'react';
import type { WorkspaceState } from '@shared/types';
import { formatShortDate } from '@/lib/api';
import { Bell, CheckCheck } from 'lucide-react';

interface NotificationsViewProps {
  state: WorkspaceState;
  busy?: boolean;
  onMarkAllRead: () => Promise<void>;
  onNavigate: (route: string) => void;
}

export function NotificationsView({
  state,
  busy,
  onMarkAllRead,
  onNavigate,
}: NotificationsViewProps) {
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#161616] pb-4">
        <div>
          <span className="text-xs font-bold rc-mono text-[#4C4940]">
            PERSISTED USER ALERTS // DEDUPLICATED
          </span>
          <h1 className="mt-1 text-3xl font-bold sm:text-5xl">Notifications</h1>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={onMarkAllRead}
            className="rc-btn rc-btn-paper text-sm"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all read ({unreadCount})
          </button>
        )}
      </div>

      {state.notifications.length === 0 ? (
        <div className="rc-card p-6">
          <h2 className="text-xl font-bold">Inbox clear</h2>
          <p className="mt-1 text-sm text-[#4C4940]">
            Automatic alerts appear here whenever candidate matches or claim stages progress.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {state.notifications.map((n) => (
            <li
              key={n.id}
              className={`rc-card flex flex-wrap items-center justify-between gap-4 p-4 ${
                n.read ? 'bg-[#FFFFFF]' : 'bg-[#FFF8E7]'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#161616] ${
                    n.kind === 'recovery'
                      ? 'bg-[#C6FF38]'
                      : n.kind === 'match'
                        ? 'bg-[#FFD600]'
                        : 'bg-[#1947FF] text-[#FFFFFF]'
                  }`}
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{n.title}</span>
                    {!n.read && (
                      <span className="border border-[#161616] bg-[#FF5722] px-1.5 py-0.5 text-[10px] font-bold text-[#161616] rc-mono">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-[#4C4940]">{n.message}</p>
                  <span className="mt-1 block text-xs rc-mono text-[#4C4940]">
                    {formatShortDate(n.createdAt)}
                  </span>
                </div>
              </div>

              {n.linkRoute && (
                <button
                  type="button"
                  onClick={() => onNavigate(n.linkRoute!)}
                  className="rc-btn rc-btn-yellow min-h-[36px] px-3 py-1.5 text-xs"
                >
                  Open {n.linkRoute}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
