import React, { useMemo, useState } from 'react';
import type { PublicReport, WorkspaceState } from '@shared/types';
import { formatShortDate } from '@/lib/api';
import { MapPin, Search } from 'lucide-react';
import { mapsLink } from '@/lib/google';

interface ExploreViewProps {
  state: WorkspaceState;
  onInspectMatch: (matchId: string) => void;
  onNavigate: (route: string) => void;
}

const PAGE_SIZE = 6;

export function ExploreView({ state, onInspectMatch, onNavigate }: ExploreViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | 'lost' | 'found'>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => [...new Set(state.reports.map((r) => r.category))].sort(),
    [state.reports]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    const list = state.reports.filter((r) => {
      if (
        q &&
        ![r.name, r.brand, r.description, r.color, r.caseNumber]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (typeFilter && r.type !== typeFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (loc && !r.approximateArea.label.toLowerCase().includes(loc)) return false;
      if (dateFilter && r.date.slice(0, 10) !== dateFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'oldest') return a.date.localeCompare(b.date);
      return b.date.localeCompare(a.date);
    });

    return list;
  }, [state.reports, query, typeFilter, categoryFilter, locationFilter, dateFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const findBestMatch = (report: PublicReport) =>
    state.matches
      .filter((m) => m.lostId === report.id || m.foundId === report.id)
      .sort((a, b) => b.score - a.score)[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#161616]/20 pb-4">
        <span className="text-xs font-bold rc-mono text-[#524E44]">
          PUBLIC CASE INDEX // PRIVACY-PRESERVING LISTINGS
        </span>
        <h1 className="mt-1 text-3xl font-bold sm:text-5xl">Explore Case Files</h1>
        <p className="mt-1.5 max-w-[64ch] text-sm text-[#524E44]">
          Only public appearance details and approximate ~500m area labels are displayed here.
          Protected identifying evidence stays locked behind ownership verification.
        </p>
      </div>

      <section
        aria-label="Filter lost and found cases"
        className="rc-card bg-[#FFFFFF] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
      >
        <label className="block space-y-1 text-xs font-bold rc-mono lg:col-span-2">
          <span>KEYWORD SEARCH</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#524E44]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Backpack, Fjallraven, LST-..."
              className="rc-input pl-9 text-sm"
            />
          </div>
        </label>

        <label className="block space-y-1 text-xs font-bold rc-mono">
          <span>TYPE</span>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as '' | 'lost' | 'found');
              setPage(1);
            }}
            className="rc-input text-sm"
          >
            <option value="">All reports</option>
            <option value="lost">Lost only</option>
            <option value="found">Found only</option>
          </select>
        </label>

        <label className="block space-y-1 text-xs font-bold rc-mono">
          <span>CATEGORY</span>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rc-input text-sm"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 text-xs font-bold rc-mono">
          <span>ZONE</span>
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Library, Sports..."
            className="rc-input text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs font-bold rc-mono">
          <span>SORT / DATE</span>
          <div className="flex gap-2">
            <select
              aria-label="Sort reports"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rc-input text-xs"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name A–Z</option>
            </select>
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="rc-input text-xs"
            />
          </div>
        </label>
      </section>

      <div className="flex items-center justify-between text-xs font-bold rc-mono">
        <span>
          SHOWING {pageItems.length} OF {filtered.length} CASE FILE{filtered.length === 1 ? '' : 'S'}
        </span>
        {(query || typeFilter || categoryFilter || locationFilter || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('');
              setCategoryFilter('');
              setLocationFilter('');
              setDateFilter('');
              setPage(1);
            }}
            className="underline text-[#1947FF]"
          >
            Reset filters
          </button>
        )}
      </div>

      {pageItems.length === 0 ? (
        <div className="rc-card p-6">
          <h2 className="text-xl font-bold">No matching case files</h2>
          <p className="mt-1 text-sm text-[#524E44]">
            Adjust your search filters or file a new lost/found report.
          </p>
          <div className="mt-4 flex gap-3">
            <button type="button" onClick={() => onNavigate('lost')} className="rc-btn rc-btn-primary">
              Report Lost Item
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((report) => {
            const match = findBestMatch(report);
            return (
              <article
                key={report.id}
                className="rc-card rc-card-interactive flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-[#161616]/15 bg-[#FFF8E7] px-4 py-2.5 text-xs font-bold rc-mono">
                    <span
                      className="rc-pill"
                      style={{
                        backgroundColor: report.type === 'lost' ? '#FF5722' : '#C6FF38',
                        color: '#161616',
                      }}
                    >
                      {report.type.toUpperCase()}
                    </span>
                    <span>{report.caseNumber}</span>
                  </div>

                  {report.image ? (
                    <img
                      src={report.image}
                      alt={report.name}
                      loading="lazy"
                      className="h-40 w-full border-b border-[#161616]/15 bg-[#FFF8E7] object-contain"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center border-b border-[#161616]/15 bg-[#FFF8E7] text-xs rc-mono text-[#524E44]">
                      NO PHOTOGRAPH ATTACHED
                    </div>
                  )}

                  <div className="p-4">
                    <div className="text-xs font-bold rc-mono text-[#524E44]">{report.category}</div>
                    <h2 className="mt-0.5 text-lg font-bold">{report.name}</h2>
                    <p className="mt-1 text-sm text-[#524E44]">{report.description}</p>
                    <dl className="mt-3 space-y-1 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="font-bold">Approximate Zone:</dt>
                        <dd className="text-right text-[#524E44]">
                          {report.approximateArea.label}
                          {mapsLink(report.approximateArea.gridLat, report.approximateArea.gridLng) && (
                            <a
                              href={mapsLink(report.approximateArea.gridLat, report.approximateArea.gridLng) ?? undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 inline-flex items-center gap-1 font-bold text-[#1947FF] underline"
                              aria-label={`Open approximate zone for ${report.name} in Google Maps (opens in new tab)`}
                            >
                              <MapPin className="h-3 w-3" aria-hidden="true" /> Map
                            </a>
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="font-bold">Observed:</dt>
                        <dd className="text-right text-[#524E44]">{formatShortDate(report.date)}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#161616]/15 bg-[#FFF8E7] px-4 py-3">
                  <span className="rc-pill bg-[#FFFFFF] text-[#161616]">
                    {report.status.toUpperCase()}
                  </span>
                  {match ? (
                    <button
                      type="button"
                      onClick={() => onInspectMatch(match.id)}
                      className="rc-btn rc-btn-yellow min-h-[36px] px-3 py-1.5 text-xs"
                    >
                      Inspect Lead ({match.score}%)
                    </button>
                  ) : (
                    <span className="text-xs text-[#524E44]">Public listing</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rc-btn rc-btn-paper text-sm"
          >
            Previous
          </button>
          <span className="text-xs font-bold rc-mono">
            PAGE {safePage} OF {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rc-btn rc-btn-paper text-sm"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
