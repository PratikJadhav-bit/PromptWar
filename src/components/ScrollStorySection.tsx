import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileSearch, MapPin, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useRevealRef } from '@/hooks/useScrollEffects';

interface StoryScene {
  step: string;
  tag: string;
  title: string;
  summary: string;
  evidenceLine: string;
  score: string;
  color: string;
  traits: string[];
  icon: React.ReactNode;
}

const SCENES: StoryScene[] = [
  {
    step: 'SCENE 01',
    tag: 'INTAKE',
    title: 'A missing backpack case is opened.',
    summary:
      'A student files LST-0412 near the Main Library Cafe. Her private clue — a crescent moon pin tucked inside the front sleeve — stays sealed away from public listings.',
    evidenceLine: 'CASE LST-0412 · LOST AT 09:00 · LIBRARY COURTYARD',
    score: 'CASE OPENED',
    color: '#FF5722',
    traits: ['Private Vault Sealed', 'EXIF Stripped'],
    icon: <FileSearch className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: 'SCENE 02',
    tag: 'ITEM DNA',
    title: 'Gemini Vision extracts Item DNA.',
    summary:
      'Multimodal vision breaks the backpack into observable physical traits: waxed navy canvas, striped front pocket, brass snap, and light base scuff.',
    evidenceLine: 'DNA TRAITS: WAXED CANVAS · NAVY · BRASS SNAP · OUTER SLEEVE',
    score: 'DNA EXTRACTED',
    color: '#FFD600',
    traits: ['Waxed Canvas', 'Navy + Ochre', 'Brass Snap'],
    icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: 'SCENE 03',
    tag: 'CANDIDATE SCREENING',
    title: 'A matching found item appears.',
    summary:
      '35 minutes later, a library visitor logs FND-0891. Candidate screening skips closed reports and category mismatches before running bounded semantic checks.',
    evidenceLine: '2 CANDIDATES SCREENED · 1 STRONG LEAD · 1 DECOY FLAGGED',
    score: '2 LEADS',
    color: '#1947FF',
    traits: ['FND-0891 Screened', 'Decoy Filtered'],
    icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: 'SCENE 04',
    tag: 'DETECTIVE WALL',
    title: 'Location, time, and visual clues align.',
    summary:
      'Context and Matching agents compute a 0.06 km Haversine proximity, +35m chronological alignment, and high visual overlap — scoring 95/100 with 100% evidence coverage.',
    evidenceLine: 'DISTANCE: 0.06 KM · TIMELINE: +35 MIN · COVERAGE: 100%',
    score: '95 / 100 MATCH',
    color: '#FFD600',
    traits: ['0.06 km Apart', '+35m Timeline', '100% Coverage'],
    icon: <MapPin className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: 'SCENE 05',
    tag: 'OWNERSHIP CHECK',
    title: 'Protected verification confirms ownership.',
    summary:
      'The Verification Agent turns protected finder clues into neutral questions without leaking answers. The owner recalls the crescent moon pin and green zipper stitching.',
    evidenceLine: 'PROTECTED EVIDENCE REVIEWED · FINDER CONFIRMED',
    score: 'VERIFIED',
    color: '#1947FF',
    traits: ['2 Questions Passed', 'Finder Approved'],
    icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: 'SCENE 06',
    tag: 'REUNITED',
    title: 'Single-use code completes the recovery.',
    summary:
      'Both parties meet at the staffed library desk. Entering the expiring 8-digit handover code closes both cases permanently and issues a sanitized receipt.',
    evidenceLine: 'CODE VERIFIED · CASE CLOSED · RECEIPT ISSUED',
    score: 'RECOVERED',
    color: '#C6FF38',
    traits: ['8-Digit Code OK', 'Case Closed'],
    icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
  },
];

export function ScrollStorySection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const refs = useRef<Array<HTMLElement | null>>([]);
  const headerReveal = useRevealRef<HTMLDivElement>();

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.sceneIndex);
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 }
    );
    refs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const active = SCENES[activeIndex] ?? SCENES[0]!;
  const progressPct = Math.round(((activeIndex + 1) / SCENES.length) * 100);

  return (
    <section
      id="story"
      aria-labelledby="story-heading"
      className="border-y-2 border-[#161616] bg-[#FFFFFF] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div
          ref={headerReveal.ref}
          className={`rc-reveal ${headerReveal.visible ? 'is-visible' : ''} mb-12 flex flex-wrap items-end justify-between gap-4`}
        >
          <div>
            <span className="rc-pill bg-[#FFF8E7] text-[#161616]">
              ILLUSTRATIVE CASE STUDY · SYNTHETIC STORYTELLING (NOT LIVE USER DATA)
            </span>
            <h2 id="story-heading" className="mt-3 text-3xl font-bold sm:text-5xl">
              How a lost backpack finds its way home.
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold rc-mono text-[#524E44]">
              SCENE {String(activeIndex + 1).padStart(2, '0')} / 06
            </span>
            <div className="h-2.5 w-32 overflow-hidden rounded-full border border-[#161616] bg-[#FFF8E7]">
              <div
                className="h-full bg-[#1947FF] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Sticky Animated Investigation Stage */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rc-card-crisp rc-paper-grid p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#161616]/20 pb-3">
                <span className="text-xs font-bold rc-mono">
                  {active.step} // {active.tag}
                </span>
                <span
                  className="rc-pill"
                  style={{
                    backgroundColor: active.color,
                    color: active.color === '#1947FF' ? '#FFFFFF' : '#161616',
                  }}
                >
                  {active.score}
                </span>
              </div>

              {/* Morphing Animated SVG Stage */}
              <div className="relative my-5 overflow-hidden rounded-xl border-2 border-[#161616] bg-[#FFFFFF] p-4">
                {activeIndex === 1 && (
                  <div
                    aria-hidden="true"
                    className="rc-scan-line pointer-events-none absolute inset-x-4 top-2 h-1 rounded-full bg-[#1947FF]"
                  />
                )}
                <svg
                  viewBox="0 0 360 175"
                  className="w-full h-auto"
                  role="img"
                  aria-label={`Illustration for ${active.title}`}
                >
                  {activeIndex === 2 && (
                    <g opacity="0.25" className="rc-radar-sweep" style={{ transformOrigin: '180px 87px' }}>
                      <path d="M180 87 L260 40 A88 88 0 0 1 268 87 Z" fill="#1947FF" />
                    </g>
                  )}

                  {/* Curved Investigation Trajectory */}
                  <path
                    d="M40 130 C 115 35, 235 142, 320 52"
                    fill="none"
                    stroke="#E5DEC9"
                    strokeWidth="4"
                    strokeDasharray="6 6"
                  />
                  <path
                    d="M40 130 C 115 35, 235 142, 320 52"
                    fill="none"
                    stroke="#1947FF"
                    strokeWidth="4"
                    strokeDasharray="340"
                    strokeDashoffset={Math.max(0, 340 - ((activeIndex + 1) / SCENES.length) * 340)}
                    className="transition-all duration-500"
                  />

                  {/* Lost Marker */}
                  <circle cx="40" cy="130" r="14" fill="#FF5722" stroke="#161616" strokeWidth="2.8" />
                  <text x="40" y="134" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#161616" fontFamily="monospace">
                    L
                  </text>

                  {/* Center Backpack Badge */}
                  <g transform="translate(142, 48)">
                    <rect x="0" y="0" width="76" height="76" rx="16" fill={active.color} stroke="#161616" strokeWidth="3" />
                    <path d="M25 24c0-10 26-10 26 0" fill="none" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
                    <rect x="20" y="24" width="36" height="38" rx="7" fill="#FFF8E7" stroke="#161616" strokeWidth="2.6" />
                    <rect x="25" y="42" width="26" height="14" rx="3" fill="#FFD600" stroke="#161616" strokeWidth="2" />
                  </g>

                  {/* Found / Reunited Marker */}
                  <circle
                    cx="320"
                    cy="52"
                    r="14"
                    fill={activeIndex >= 2 ? '#C6FF38' : '#FFFFFF'}
                    stroke="#161616"
                    strokeWidth="2.8"
                  />
                  <text x="320" y="56" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#161616" fontFamily="monospace">
                    {activeIndex === 5 ? '✓' : 'F'}
                  </text>
                </svg>

                {activeIndex === 5 && (
                  <div className="rc-stamp absolute right-4 bottom-3 rounded-lg border-2 border-[#161616] bg-[#C6FF38] px-3 py-1 text-xs font-extrabold rc-mono shadow-[2px_2px_0_#161616]">
                    CASE CLOSED
                  </div>
                )}
              </div>

              <h3 className="text-xl font-bold">{active.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#524E44]">{active.summary}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {active.traits.map((trait) => (
                  <span
                    key={trait}
                    className="rounded-full border border-[#161616] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-bold rc-mono"
                  >
                    {trait}
                  </span>
                ))}
              </div>

              <div className="mt-4 border-t border-[#161616]/20 pt-3 text-[11px] font-bold rc-mono text-[#161616]">
                {active.evidenceLine}
              </div>
            </div>
          </div>

          {/* Scrollable 6 Scene Timeline Cards */}
          <div className="space-y-4 lg:col-span-7">
            {SCENES.map((scene, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <article
                  key={scene.step}
                  ref={(el) => {
                    refs.current[idx] = el;
                  }}
                  data-scene-index={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer rounded-2xl border-2 p-5 transition-all duration-300 ${
                    isCurrent
                      ? 'border-[#161616] bg-[#FFF8E7] shadow-[5px_5px_0_#161616] -translate-y-0.5'
                      : 'border-[#161616]/20 bg-[#FFFFFF] hover:border-[#161616]/60 hover:bg-[#FFF8E7]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#161616]"
                        style={{
                          backgroundColor: scene.color,
                          color: scene.color === '#1947FF' ? '#FFFFFF' : '#161616',
                        }}
                      >
                        {scene.icon}
                      </span>
                      <span className="text-xs font-bold rc-mono">
                        {scene.step} · {scene.tag}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      aria-pressed={isCurrent}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold rc-mono transition-colors ${
                        isCurrent
                          ? 'border-[#161616] bg-[#FFD600] text-[#161616]'
                          : 'border-[#161616]/30 bg-[#FFFFFF] text-[#524E44]'
                      }`}
                    >
                      {isCurrent ? 'ACTIVE SCENE' : 'INSPECT'}
                    </button>
                  </div>
                  <h3 className="mt-3 text-lg font-bold sm:text-xl">{scene.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#524E44]">{scene.summary}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
