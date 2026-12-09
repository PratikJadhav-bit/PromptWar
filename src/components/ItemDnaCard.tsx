import React from 'react';
import type { ItemDNA } from '@shared/types';
import { Fingerprint } from 'lucide-react';

interface ItemDnaCardProps {
  dna: ItemDNA | null;
  source: 'gemini' | 'heuristic' | 'synthetic' | 'none';
  caseNumber: string;
}

export function ItemDnaCard({ dna, source, caseNumber }: ItemDnaCardProps) {
  if (!dna) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-[#161616]/35 bg-[#FFF8E7] p-4 text-sm text-[#524E44]">
        Item DNA attributes have not been extracted for {caseNumber}.
      </div>
    );
  }

  const traitGroups = [
    { label: 'Category', value: dna.category || 'Unspecified', color: '#FFD600' },
    { label: 'Brand', value: dna.brand || 'Unbranded / unknown', color: '#FFFFFF' },
    { label: 'Colors', value: dna.colors.length ? dna.colors.join(', ') : 'Not specified', color: '#FF5722' },
    { label: 'Material', value: dna.material || 'Not observed', color: '#C6FF38' },
    { label: 'Shape', value: dna.shape || 'Not observed', color: '#FFF8E7' },
    { label: 'Markings', value: dna.markings.length ? dna.markings.join(', ') : 'None recorded', color: '#FFD600' },
    { label: 'Visible wear', value: dna.damage.length ? dna.damage.join(', ') : 'None reported', color: '#FFFFFF' },
    { label: 'Accessories', value: dna.accessories.length ? dna.accessories.join(', ') : 'None recorded', color: '#C6FF38' },
  ];

  const ringSeeds = [
    dna.colors.length,
    dna.markings.length,
    dna.accessories.length,
    dna.damage.length,
    dna.descriptionAttributes.length,
  ];

  const sourceBadge =
    source === 'gemini'
      ? 'GEMINI VISION EXTRACTED'
      : source === 'synthetic'
        ? 'SYNTHETIC DEMO DNA'
        : 'TEXT-DERIVED HEURISTIC DNA';

  return (
    <section
      aria-label={`Item DNA profile for ${caseNumber}`}
      className="rc-card p-5 border-2 border-[#161616]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#161616]/15 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#161616] bg-[#FFD600]">
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h4 className="text-base font-bold leading-tight">Item DNA · {caseNumber}</h4>
            <p className="text-[11px] text-[#524E44]">
              Explainable observed characteristics (not a biometric guarantee)
            </p>
          </div>
        </div>
        <span className="rc-pill bg-[#FFF8E7] text-[#161616]">{sourceBadge}</span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#161616] bg-[#FFF8E7] p-4 md:col-span-4">
          <svg
            viewBox="0 0 120 120"
            className="h-28 w-28"
            role="img"
            aria-label={`Fingerprint-style visual encoding of ${caseNumber} traits`}
          >
            <rect x="4" y="4" width="112" height="112" rx="18" fill="#FFFFFF" stroke="#161616" strokeWidth="2.5" />
            {[
              { r: 42, color: '#1947FF', dash: `${45 + (ringSeeds[0] ?? 1) * 14} 18` },
              { r: 34, color: '#FF5722', dash: `${38 + (ringSeeds[1] ?? 1) * 12} 14` },
              { r: 26, color: '#161616', dash: `${32 + (ringSeeds[2] ?? 1) * 10} 10` },
              { r: 18, color: '#FFD600', dash: `${26 + (ringSeeds[3] ?? 0) * 8} 8` },
              { r: 10, color: '#C6FF38', dash: `${18 + (ringSeeds[4] ?? 1) * 6} 6` },
            ].map((ring, idx) => (
              <circle
                key={ring.r}
                cx="60"
                cy="60"
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ring.dash}
                transform={`rotate(${idx * 37} 60 60)`}
              />
            ))}
            <circle cx="60" cy="60" r="4" fill="#161616" />
          </svg>
          <span className="mt-2 text-[11px] font-bold rc-mono text-center">
            {dna.colors.slice(0, 2).join(' + ') || 'OBSERVED TRAITS'}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:col-span-8">
          {traitGroups.map((trait) => (
            <div
              key={trait.label}
              className="rounded-xl border border-[#161616]/20 bg-[#FFF8E7] px-3 py-2"
            >
              <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase rc-mono text-[#524E44]">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-[#161616]"
                  style={{ backgroundColor: trait.color }}
                  aria-hidden="true"
                />
                {trait.label}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#161616]">{trait.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {dna.uncertain.length > 0 && (
        <div className="mt-3 rounded-xl border border-[#161616]/20 bg-[#FFF8E7] px-3 py-2 text-xs text-[#524E44]">
          <strong className="rc-mono text-[#161616]">UNCERTAIN / NOTES: </strong>
          {dna.uncertain.join(' · ')}
        </div>
      )}
    </section>
  );
}
