import React, { useState } from 'react';
import { ArrowUpRight, Play, Plus, Search } from 'lucide-react';

interface HeroItem {
  id: string;
  caseId: string;
  name: string;
  clue: string;
  zone: string;
  accent: string;
  x: number;
  y: number;
  rot: number;
}

const HERO_ITEMS: HeroItem[] = [
  {
    id: 'backpack',
    caseId: 'CASE #041',
    name: 'Waxed Canvas Backpack',
    clue: 'Navy canvas · Striped front pocket · Brass snap',
    zone: 'Library Courtyard',
    accent: '#FFD600',
    x: 48,
    y: 44,
    rot: -4,
  },
  {
    id: 'headphones',
    caseId: 'CASE #042',
    name: 'Studio Headphones',
    clue: 'Vivid coral cups · Matte headband · Scuffed hinge',
    zone: 'Design Studio',
    accent: '#FF5722',
    x: 19,
    y: 23,
    rot: -12,
  },
  {
    id: 'bottle',
    caseId: 'CASE #043',
    name: 'Insulated Water Bottle',
    clue: 'Ultramarine steel · Lime silicone sleeve',
    zone: 'Sports Hall',
    accent: '#1947FF',
    x: 80,
    y: 25,
    rot: 10,
  },
  {
    id: 'wallet',
    caseId: 'CASE #044',
    name: 'Stitched Leather Wallet',
    clue: 'Carbon black · Contrast cream stitch · Brass snap',
    zone: 'Main Cafeteria',
    accent: '#C6FF38',
    x: 20,
    y: 74,
    rot: -8,
  },
  {
    id: 'keys',
    caseId: 'CASE #045',
    name: 'Brass Keyring Set',
    clue: '2 notched brass keys · Lime fob tag',
    zone: 'Bus Shelter B',
    accent: '#FFD600',
    x: 79,
    y: 73,
    rot: 11,
  },
  {
    id: 'camera',
    caseId: 'CASE #046',
    name: 'Compact Rangefinder Camera',
    clue: 'Silver top plate · Orange shutter button · 35mm lens',
    zone: 'Auditorium Lawn',
    accent: '#FF5722',
    x: 50,
    y: 83,
    rot: 3,
  },
];

interface HeroSectionProps {
  onNavigate: (route: string) => void;
  onStartDemo: () => void;
  busy?: boolean;
}

export function HeroSection({ onNavigate, onStartDemo, busy }: HeroSectionProps) {
  const [selectedId, setSelectedId] = useState<string>('backpack');
  const [tilt, setTilt] = useState<{ rx: number; ry: number; lx: number; ly: number }>({
    rx: 0,
    ry: 0,
    lx: 48,
    ly: 44,
  });

  const activeItem = HERO_ITEMS.find((item) => item.id === selectedId) ?? HERO_ITEMS[0]!;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -4.5;
    const ry = ((px - 50) / 50) * 4.5;
    setTilt({
      rx,
      ry,
      lx: Math.max(12, Math.min(88, px)),
      ly: Math.max(12, Math.min(88, py)),
    });
  };

  const selectItem = (item: HeroItem) => {
    setSelectedId(item.id);
    setTilt((prev) => ({ ...prev, lx: item.x, ly: item.y }));
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto max-w-[1320px] px-4 pt-6 pb-12 sm:px-8 lg:pt-10 lg:pb-16"
    >
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left Asymmetric Editorial Column */}
        <div className="flex flex-col justify-between gap-6 lg:col-span-6 lg:pr-4">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2.5 border-2 border-[#161616] bg-[#FFD600] px-3 py-1.5 text-xs font-bold uppercase tracking-widest rc-mono shadow-[3px_3px_0_#161616]">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF5722] border border-[#161616]" aria-hidden="true" />
              RECLAIM AI // DIGITAL DETECTIVE AGENCY
            </div>

            <h1
              id="hero-heading"
              className="text-5xl font-bold leading-[0.94] tracking-tight sm:text-7xl xl:text-[5.25rem]"
            >
              MISSING?
              <br />
              <span className="inline-block bg-[#FFD600] px-2 py-0.5 border-2 border-[#161616] shadow-[4px_4px_0_#161616] mt-1">
                NOT FOR LONG.
              </span>
            </h1>

            <p className="text-lg font-bold tracking-tight text-[#161616] sm:text-xl">
              EVERY LOST ITEM HAS A STORY. LET&apos;S GIVE IT A HAPPY ENDING.
            </p>

            <p className="max-w-[54ch] text-base leading-relaxed text-[#4C4940]">
              Open an investigation instead of scrolling endless bulletin boards. RECLAIM AI extracts
              multimodal <strong className="text-[#161616]">Item DNA</strong>, weighs time and geography,
              verifies ownership via protected clues, and coordinates single-use handover codes.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('lost')}
                className="rc-btn rc-btn-primary text-base px-5 py-3"
              >
                Open a Lost Item Case
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('found')}
                className="rc-btn rc-btn-paper text-base px-5 py-3"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Report a Found Item
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={onStartDemo}
                className="rc-btn rc-btn-yellow text-base px-5 py-3"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Experience the AI Detective
                <span className="ml-1 border border-[#161616] bg-[#FFF8E7] px-1.5 py-0.5 text-[11px] rc-mono">
                  ~90S DEMO
                </span>
              </button>
              <span className="text-xs font-semibold text-[#4C4940] rc-mono">
                ISOLATED CAMPUS SCENARIO · OWNER &amp; FINDER ROLES
              </span>
            </div>
          </div>
        </div>

        {/* Right Interactive Evidence Desk Composition */}
        <div className="lg:col-span-6">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() =>
              setTilt({ rx: 0, ry: 0, lx: activeItem.x, ly: activeItem.y })
            }
            className="rc-card rc-evidence-board relative flex min-h-[430px] flex-col justify-between overflow-hidden p-4 sm:min-h-[500px] sm:p-5"
            style={{
              perspective: '900px',
            }}
          >
            {/* Top Specimen Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] pb-2.5 text-[11px] font-bold rc-mono">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                EVIDENCE DESK // PLATE 01
              </span>
              <span className="whitespace-nowrap bg-[#C6FF38] border border-[#161616] px-2 py-0.5">
                6 SPECIMENS
              </span>
            </div>

            {/* Interactive 3D Tilted Evidence Canvas */}
            <div
              className="relative my-3 flex-1 min-h-[290px] transition-transform duration-150 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              {/* Connecting Evidence SVG Lines */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {HERO_ITEMS.map((item) => (
                  <line
                    key={item.id}
                    x1={tilt.lx}
                    y1={tilt.ly}
                    x2={item.x}
                    y2={item.y}
                    stroke={item.id === activeItem.id ? '#1947FF' : '#161616'}
                    strokeWidth={item.id === activeItem.id ? '0.65' : '0.35'}
                    strokeDasharray={item.id === activeItem.id ? 'none' : '1.5 1.5'}
                    opacity={item.id === activeItem.id ? 0.95 : 0.35}
                  />
                ))}
              </svg>

              {/* Floating Everyday Belongings (Interactive Buttons for Full Keyboard + Pointer Access) */}
              {HERO_ITEMS.map((item) => {
                const isActive = item.id === activeItem.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    onFocus={() => selectItem(item)}
                    aria-pressed={isActive}
                    aria-label={`Inspect ${item.name} (${item.caseId}): ${item.clue}`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      transform: `translate(-50%, -50%) rotate(${isActive ? 0 : item.rot}deg) scale(${isActive ? 1.08 : 1})`,
                    }}
                    className={`group absolute z-10 flex flex-col items-center rounded border-2 border-[#161616] p-1.5 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#1947FF] ${
                      isActive
                        ? 'bg-[#FFF8E7] shadow-[4px_4px_0_#1947FF] z-20'
                        : 'bg-[#FFFFFF]/95 shadow-[2px_2px_0_#161616] hover:bg-[#FFF8E7]'
                    }`}
                  >
                    <BelongingSvg id={item.id} />
                    <span className="mt-1 px-1 text-[10px] font-bold leading-none rc-mono bg-[#FFD600] border border-[#161616]">
                      {item.caseId}
                    </span>
                  </button>
                );
              })}

              {/* Animated Magnifying Glass Lens */}
              <div
                aria-hidden="true"
                style={{
                  left: `${tilt.lx}%`,
                  top: `${tilt.ly}%`,
                  transform: 'translate(-22%, -62%)',
                }}
                className="pointer-events-none absolute z-30 h-16 w-16 rounded-full border-[3px] border-[#161616] bg-[#1947FF]/12 shadow-[0_0_0_2px_#FFD600] transition-all duration-150"
              >
                <div className="absolute -bottom-4 -right-3 h-2.5 w-7 rotate-45 rounded-sm border-2 border-[#161616] bg-[#FF5722]" />
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#161616] bg-[#161616] px-1.5 py-0.5 text-[9px] font-bold text-[#C6FF38] rc-mono">
                  SCANNING
                </span>
              </div>
            </div>

            {/* Active Specimen Evidence Readout (Static Accessible Fallback) */}
            <div
              className="relative z-10 flex flex-col gap-1 border-2 border-[#161616] bg-[#FFFFFF] p-3 shadow-[3px_3px_0_#161616] sm:flex-row sm:items-center sm:justify-between"
              aria-live="polite"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold rc-mono">
                  <span
                    className="inline-block px-1.5 py-0.5 border border-[#161616]"
                    style={{ backgroundColor: activeItem.accent }}
                  >
                    {activeItem.caseId}
                  </span>
                  <span>ZONE: {activeItem.zone.toUpperCase()}</span>
                </div>
                <p className="mt-1 font-bold text-[#161616] text-sm sm:text-base">
                  {activeItem.name}
                </p>
                <p className="text-xs text-[#4C4940]">{activeItem.clue}</p>
              </div>
              <span className="shrink-0 self-start border border-[#161616] bg-[#C6FF38] px-2 py-1 text-[11px] font-bold rc-mono sm:self-center">
                CLICK ANY ITEM
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BelongingSvg({ id }: { id: string }) {
  switch (id) {
    case 'backpack':
      return (
        <svg viewBox="0 0 80 72" className="h-14 w-16 sm:h-16 sm:w-20" aria-hidden="true">
          <path d="M29 18c0-10 22-10 22 0" fill="none" stroke="#161616" strokeWidth="3.5" />
          <rect x="18" y="18" width="44" height="46" rx="8" fill="#FFD600" stroke="#161616" strokeWidth="3" />
          <rect x="24" y="40" width="32" height="18" rx="4" fill="#FF5722" stroke="#161616" strokeWidth="2.5" />
          <line x1="27" y1="47" x2="53" y2="47" stroke="#FFF8E7" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="40" cy="30" r="5" fill="#1947FF" stroke="#161616" strokeWidth="2" />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <path d="M18 44V34c0-14 44-14 44 0v10" fill="none" stroke="#161616" strokeWidth="5" strokeLinecap="round" />
          <rect x="12" y="38" width="14" height="22" rx="6" fill="#FF5722" stroke="#161616" strokeWidth="2.8" />
          <rect x="54" y="38" width="14" height="22" rx="6" fill="#FF5722" stroke="#161616" strokeWidth="2.8" />
        </svg>
      );
    case 'bottle':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="33" y="7" width="14" height="8" rx="2" fill="#161616" />
          <rect x="27" y="15" width="26" height="48" rx="7" fill="#1947FF" stroke="#161616" strokeWidth="3" />
          <rect x="27" y="34" width="26" height="14" fill="#C6FF38" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );
    case 'wallet':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="13" y="20" width="54" height="36" rx="4" fill="#161616" />
          <rect x="17" y="24" width="46" height="28" rx="2" fill="none" stroke="#FFF8E7" strokeWidth="2" strokeDasharray="3 3" />
          <rect x="46" y="32" width="22" height="12" rx="4" fill="#FFD600" stroke="#161616" strokeWidth="2.2" />
          <circle cx="53" cy="38" r="2.2" fill="#161616" />
        </svg>
      );
    case 'keys':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <circle cx="38" cy="20" r="10" fill="none" stroke="#161616" strokeWidth="3.5" />
          <path d="M35 28l-9 28 7 3 4-7 4-2-2-6 5-14" fill="#FFD600" stroke="#161616" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="44" y="27" width="14" height="22" rx="4" fill="#C6FF38" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="14" y="22" width="52" height="34" rx="5" fill="#FFF8E7" stroke="#161616" strokeWidth="3" />
          <rect x="14" y="22" width="52" height="11" rx="3" fill="#161616" />
          <circle cx="42" cy="41" r="10" fill="#1947FF" stroke="#161616" strokeWidth="2.5" />
          <circle cx="42" cy="41" r="4" fill="#FFD600" />
          <circle cx="56" cy="19" r="3.5" fill="#FF5722" stroke="#161616" strokeWidth="2" />
        </svg>
      );
  }
}
