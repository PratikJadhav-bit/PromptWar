import React, { useState } from 'react';
import { ArrowUpRight, Play, Plus, Search, Sparkles } from 'lucide-react';

interface HeroItem {
  id: string;
  caseId: string;
  name: string;
  material: string;
  colors: string[];
  clue: string;
  zone: string;
  accent: string;
  x: number;
  y: number;
  floatClass: 'rc-float-a' | 'rc-float-b';
  delay: string;
}

const HERO_ITEMS: HeroItem[] = [
  {
    id: 'backpack',
    caseId: 'CASE #041',
    name: 'Waxed Canvas Backpack',
    material: 'Waxed Canvas',
    colors: ['#1947FF', '#FFD600'],
    clue: 'Striped front pocket · Brass snap · Crescent pin inside',
    zone: 'Library Courtyard',
    accent: '#FFD600',
    x: 50,
    y: 45,
    floatClass: 'rc-float-a',
    delay: '0s',
  },
  {
    id: 'headphones',
    caseId: 'CASE #042',
    name: 'Studio Headphones',
    material: 'Anodized Alloy',
    colors: ['#FF5722', '#161616'],
    clue: 'Coral earcups · Matte headband · Right hinge scuff',
    zone: 'Design Studio',
    accent: '#FF5722',
    x: 19,
    y: 24,
    floatClass: 'rc-float-b',
    delay: '0.4s',
  },
  {
    id: 'bottle',
    caseId: 'CASE #043',
    name: 'Insulated Water Bottle',
    material: 'Brushed Steel',
    colors: ['#1947FF', '#C6FF38'],
    clue: 'Ultramarine body · Lime silicone grip · Matte cap',
    zone: 'Sports Hall',
    accent: '#1947FF',
    x: 81,
    y: 25,
    floatClass: 'rc-float-a',
    delay: '0.8s',
  },
  {
    id: 'wallet',
    caseId: 'CASE #044',
    name: 'Stitched Leather Wallet',
    material: 'Full-Grain Leather',
    colors: ['#161616', '#FFD600'],
    clue: 'Carbon black · Cream saddle stitch · Brass clasp',
    zone: 'Main Cafeteria',
    accent: '#C6FF38',
    x: 20,
    y: 73,
    floatClass: 'rc-float-b',
    delay: '1.1s',
  },
  {
    id: 'keys',
    caseId: 'CASE #045',
    name: 'Brass Keyring Set',
    material: 'Solid Brass',
    colors: ['#FFD600', '#C6FF38'],
    clue: '2 notched keys · Acid-lime silicone fob tag',
    zone: 'Bus Shelter B',
    accent: '#FFD600',
    x: 80,
    y: 72,
    floatClass: 'rc-float-a',
    delay: '1.4s',
  },
  {
    id: 'camera',
    caseId: 'CASE #046',
    name: 'Rangefinder Camera',
    material: 'Magnesium Alloy',
    colors: ['#161616', '#FF5722'],
    clue: 'Silver top plate · Orange shutter release · 35mm lens',
    zone: 'Auditorium Lawn',
    accent: '#FF5722',
    x: 50,
    y: 82,
    floatClass: 'rc-float-b',
    delay: '0.6s',
  },
];

interface HeroSectionProps {
  onNavigate: (route: string) => void;
  onQuickReport: (mode: 'lost' | 'found', initialQuery: string) => void;
  onStartDemo: () => void;
  busy?: boolean;
}

export function HeroSection({
  onNavigate,
  onQuickReport,
  onStartDemo,
  busy,
}: HeroSectionProps) {
  const [selectedId, setSelectedId] = useState<string>('backpack');
  const [quickText, setQuickText] = useState('');
  const [tilt, setTilt] = useState<{ rx: number; ry: number; lx: number; ly: number }>({
    rx: 0,
    ry: 0,
    lx: 50,
    ly: 45,
  });

  const activeItem = HERO_ITEMS.find((item) => item.id === selectedId) ?? HERO_ITEMS[0]!;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -4;
    const ry = ((px - 50) / 50) * 4;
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
      className="mx-auto max-w-[1320px] px-4 pt-6 pb-14 sm:px-8 lg:pt-10 lg:pb-20"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left Editorial Action Column */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rc-pill bg-[#FFD600] text-[#161616] shadow-[2px_2px_0_#161616]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="rc-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#FF5722]" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FF5722] border border-[#161616]" />
              </span>
              RECLAIM AI // DIGITAL DETECTIVE AGENCY
            </span>
          </div>

          <div className="space-y-3">
            <h1
              id="hero-heading"
              className="text-5xl font-bold leading-[0.94] tracking-tight sm:text-7xl xl:text-[5.25rem]"
            >
              MISSING?
              <br />
              <span className="mt-2 inline-block rounded-xl border-2 border-[#161616] bg-[#FFD600] px-3.5 py-1 shadow-[5px_5px_0_#161616]">
                NOT FOR LONG.
              </span>
            </h1>

            <p className="pt-1 text-base font-extrabold tracking-tight text-[#161616] sm:text-lg">
              EVERY LOST ITEM HAS A STORY. LET&apos;S GIVE IT A HAPPY ENDING.
            </p>
          </div>

          <p className="max-w-[54ch] text-base leading-relaxed text-[#524E44]">
            Skip endless bulletin boards. Open a digital case and let autonomous agents extract{' '}
            <strong className="text-[#161616]">Item DNA</strong>, align time and location, verify
            ownership with protected clues, and hand back belongings via single-use codes.
          </p>

          {/* Immediately Useful Quick Triage Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onQuickReport('lost', quickText.trim());
            }}
            className="rc-card p-2 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <label className="sr-only" htmlFor="hero-quick-item">
              Describe what you lost or found
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#524E44]"
                aria-hidden="true"
              />
              <input
                id="hero-quick-item"
                type="text"
                maxLength={100}
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="What went missing? e.g., Navy backpack near library..."
                className="w-full rounded-lg bg-transparent py-2.5 pl-9 pr-3 text-sm font-medium text-[#161616] placeholder:text-[#524E44]/75 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rc-btn rc-btn-primary min-h-[40px] px-4 py-2 text-xs sm:text-sm"
              >
                Open a Lost Item Case
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          {/* Secondary Utility & Demo Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onQuickReport('found', quickText.trim())}
              className="rc-btn rc-btn-paper text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Report a Found Item
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onStartDemo}
              className="rc-btn rc-btn-yellow text-sm"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Experience the AI Detective
              <span className="rounded-full border border-[#161616] bg-[#FFF8E7] px-2 py-0.5 text-[10px] rc-mono">
                ~90S DEMO
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-xs font-bold text-[#1947FF] underline underline-offset-4 hover:text-[#161616] rc-mono"
            >
              Browse Public Index →
            </button>
          </div>
        </div>

        {/* Right Interactive 3D Specimen Studio */}
        <div className="lg:col-span-6">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() =>
              setTilt({ rx: 0, ry: 0, lx: activeItem.x, ly: activeItem.y })
            }
            className="rc-card-crisp rc-evidence-board relative flex min-h-[450px] flex-col justify-between overflow-hidden p-4 sm:min-h-[520px] sm:p-6"
            style={{ perspective: '1000px' }}
          >
            {/* Header Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#161616]/20 pb-3 text-[11px] font-bold rc-mono">
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#1947FF]" aria-hidden="true" />
                EVIDENCE DESK // INTERACTIVE SPECIMENS
              </span>
              <span className="rc-pill bg-[#C6FF38] text-[#161616]">6 ACTIVE ITEMS</span>
            </div>

            {/* 3D Floating Belongings Canvas */}
            <div
              className="relative my-3 flex-1 min-h-[300px] transition-transform duration-200 ease-out"
              style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
            >
              {/* Ambient Radar Rings Behind Center */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              >
                <circle cx="50" cy="48" r="22" fill="none" stroke="#161616" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
                <circle cx="50" cy="48" r="38" fill="none" stroke="#161616" strokeWidth="0.35" strokeDasharray="2 2" />
              </svg>

              {/* Connecting Vector Lines */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {HERO_ITEMS.map((item) => {
                  const active = item.id === activeItem.id;
                  return (
                    <line
                      key={item.id}
                      x1={tilt.lx}
                      y1={tilt.ly}
                      x2={item.x}
                      y2={item.y}
                      stroke={active ? '#1947FF' : '#161616'}
                      strokeWidth={active ? '0.65' : '0.3'}
                      strokeDasharray={active ? 'none' : '1.4 1.4'}
                      opacity={active ? 0.9 : 0.28}
                    />
                  );
                })}
              </svg>

              {/* Floating Specimen Pods */}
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
                      animationDelay: item.delay,
                    }}
                    className={`${item.floatClass} group absolute z-10 flex flex-col items-center rounded-2xl border-2 border-[#161616] p-2 transition-all duration-200 ${
                      isActive
                        ? 'z-20 scale-110 bg-[#FFFFFF] shadow-[0_14px_26px_-8px_rgba(25,71,255,0.35)] ring-2 ring-[#1947FF]'
                        : 'bg-[#FFFFFF]/92 shadow-[0_6px_16px_-6px_rgba(22,22,22,0.18)] hover:scale-105 hover:bg-[#FFFFFF]'
                    }`}
                  >
                    <BelongingSvg id={item.id} />
                    <span
                      className="mt-1 rounded-full border border-[#161616] px-2 py-0.5 text-[9px] font-bold leading-none rc-mono"
                      style={{
                        backgroundColor: isActive ? '#FFD600' : '#FFF8E7',
                        color: '#161616',
                      }}
                    >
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
                  transform: 'translate(-20%, -65%)',
                }}
                className="pointer-events-none absolute z-30 h-16 w-16 rounded-full border-[3px] border-[#161616] bg-[#1947FF]/12 shadow-[0_0_0_2px_#FFD600] transition-all duration-150"
              >
                <div className="absolute -bottom-4 -right-3 h-2.5 w-7 rotate-45 rounded-full border-2 border-[#161616] bg-[#FF5722]" />
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#161616] bg-[#161616] px-2 py-0.5 text-[9px] font-bold text-[#C6FF38] rc-mono">
                  DNA SCAN
                </span>
              </div>
            </div>

            {/* Live Selected Specimen Readout */}
            <div
              className="relative z-10 flex flex-col gap-3 rounded-xl border-2 border-[#161616] bg-[#FFFFFF] p-3.5 shadow-[0_6px_18px_-6px_rgba(22,22,22,0.15)] sm:flex-row sm:items-center sm:justify-between"
              aria-live="polite"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold rc-mono">
                  <span
                    className="rounded-full border border-[#161616] px-2 py-0.5"
                    style={{ backgroundColor: activeItem.accent, color: '#161616' }}
                  >
                    {activeItem.caseId}
                  </span>
                  <span className="text-[#524E44]">{activeItem.zone.toUpperCase()}</span>
                  <span className="rounded-full bg-[#FFF8E7] border border-[#161616]/25 px-2 py-0.5">
                    {activeItem.material}
                  </span>
                </div>
                <p className="font-bold text-[#161616] text-base">{activeItem.name}</p>
                <p className="text-xs text-[#524E44]">{activeItem.clue}</p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="flex items-center -space-x-1" aria-hidden="true">
                  {activeItem.colors.map((c) => (
                    <span
                      key={c}
                      className="h-5 w-5 rounded-full border-2 border-[#161616]"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <span className="rounded-full border border-[#161616] bg-[#C6FF38] px-2.5 py-1 text-[10px] font-bold rc-mono">
                  CLICK ANY
                </span>
              </div>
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
        <svg viewBox="0 0 84 74" className="h-14 w-16 sm:h-16 sm:w-20" aria-hidden="true">
          <path d="M30 19c0-11 24-11 24 0" fill="none" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="19" y="18" width="46" height="48" rx="11" fill="#1947FF" stroke="#161616" strokeWidth="3" />
          <rect x="24" y="22" width="36" height="14" rx="5" fill="#2F5BFF" />
          <rect x="25" y="40" width="34" height="20" rx="5" fill="#FFD600" stroke="#161616" strokeWidth="2.5" />
          <line x1="29" y1="48" x2="55" y2="48" stroke="#161616" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="42" cy="31" r="4.5" fill="#FFF8E7" stroke="#161616" strokeWidth="2" />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <path d="M18 44V33c0-15 44-15 44 0v11" fill="none" stroke="#161616" strokeWidth="5" strokeLinecap="round" />
          <path d="M23 35c3-10 31-10 34 0" fill="none" stroke="#FFD600" strokeWidth="2" strokeLinecap="round" />
          <rect x="11" y="37" width="15" height="23" rx="7" fill="#FF5722" stroke="#161616" strokeWidth="2.8" />
          <rect x="54" y="37" width="15" height="23" rx="7" fill="#FF5722" stroke="#161616" strokeWidth="2.8" />
        </svg>
      );
    case 'bottle':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="33" y="7" width="14" height="8" rx="3" fill="#161616" />
          <rect x="27" y="15" width="26" height="49" rx="8" fill="#1947FF" stroke="#161616" strokeWidth="3" />
          <rect x="27" y="35" width="26" height="15" fill="#C6FF38" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );
    case 'wallet':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="13" y="20" width="54" height="36" rx="6" fill="#161616" />
          <rect x="17" y="24" width="46" height="28" rx="4" fill="none" stroke="#FFF8E7" strokeWidth="1.8" strokeDasharray="3 3" />
          <rect x="46" y="32" width="22" height="12" rx="5" fill="#FFD600" stroke="#161616" strokeWidth="2.2" />
          <circle cx="53" cy="38" r="2.2" fill="#161616" />
        </svg>
      );
    case 'keys':
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <circle cx="38" cy="20" r="10" fill="none" stroke="#161616" strokeWidth="3.5" />
          <path d="M35 28l-9 28 7 3 4-7 4-2-2-6 5-14" fill="#FFD600" stroke="#161616" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="44" y="27" width="14" height="22" rx="5" fill="#C6FF38" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 72" className="h-12 w-14 sm:h-14 sm:w-16" aria-hidden="true">
          <rect x="14" y="22" width="52" height="34" rx="7" fill="#FFF8E7" stroke="#161616" strokeWidth="3" />
          <rect x="14" y="22" width="52" height="11" rx="4" fill="#161616" />
          <circle cx="42" cy="41" r="10" fill="#1947FF" stroke="#161616" strokeWidth="2.5" />
          <circle cx="42" cy="41" r="4" fill="#FFD600" />
          <circle cx="56" cy="19" r="3.5" fill="#FF5722" stroke="#161616" strokeWidth="2" />
        </svg>
      );
  }
}
