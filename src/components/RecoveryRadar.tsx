import React from 'react';
import type { IntegrationStatus, MatchRecord, PublicReport } from '@shared/types';
import { Compass, MapPin } from 'lucide-react';

interface RecoveryRadarProps {
  lost: PublicReport | undefined;
  found: PublicReport | undefined;
  match: MatchRecord;
  integrations: IntegrationStatus;
}

export function RecoveryRadar({ lost, found, match, integrations }: RecoveryRadarProps) {
  const distanceLabel =
    match.distanceKm !== null
      ? `${match.distanceKm.toFixed(2)} km apart`
      : 'Coordinates unavailable (text zone comparison)';

  const lostArea = lost?.approximateArea.label || 'Approximate lost zone';
  const foundArea = found?.approximateArea.label || 'Approximate found zone';
  const hasMapKey = integrations.googleMapsConfigured && Boolean(integrations.googleMapsApiKey);

  // Relative schematic coordinates normalized cleanly inside viewBox 0..320 x 0..170
  const lostGrid = lost?.approximateArea;
  const foundGrid = found?.approximateArea;
  let lostPt = { x: 86, y: 102 };
  let foundPt = { x: 228, y: 66 };

  if (
    lostGrid?.gridLat !== undefined &&
    lostGrid?.gridLng !== undefined &&
    foundGrid?.gridLat !== undefined &&
    foundGrid?.gridLng !== undefined
  ) {
    const dLat = foundGrid.gridLat - lostGrid.gridLat;
    const dLng = foundGrid.gridLng - lostGrid.gridLng;
    if (Math.abs(dLat) < 1e-6 && Math.abs(dLng) < 1e-6) {
      lostPt = { x: 138, y: 96 };
      foundPt = { x: 182, y: 80 };
    } else {
      const maxDelta = Math.max(0.005, Math.abs(dLat), Math.abs(dLng));
      lostPt = {
        x: Math.round(160 - (dLng / maxDelta) * 58),
        y: Math.round(88 + (dLat / maxDelta) * 34),
      };
      foundPt = {
        x: Math.round(160 + (dLng / maxDelta) * 58),
        y: Math.round(88 - (dLat / maxDelta) * 34),
      };
    }
  }

  return (
    <section
      aria-labelledby="radar-heading"
      className="border-2 border-[#161616] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#161616]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center border-2 border-[#161616] bg-[#1947FF] text-[#FFFFFF]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h4 id="radar-heading" className="text-base font-bold leading-tight">
              Recovery Radar · Approximate Zone Intelligence
            </h4>
            <p className="text-[11px] text-[#4C4940]">
              Privacy-preserving ~500m grids; exact private coordinates are never exposed.
            </p>
          </div>
        </div>
        <span className="border border-[#161616] bg-[#FFD600] px-2 py-0.5 text-[11px] font-bold rc-mono">
          {hasMapKey ? 'GOOGLE MAPS PLATFORM' : 'SCHEMATIC HAVERSINE RADAR'}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {hasMapKey && lostGrid?.gridLat !== undefined && foundGrid?.gridLat !== undefined ? (
            <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3 text-sm">
              <p className="font-bold">
                Google Maps Static Zone Preview (500m privacy-rounded grid)
              </p>
              <img
                alt={`Map showing approximate distance (${distanceLabel}) between ${lostArea} and ${foundArea}`}
                className="mt-2 h-48 w-full border border-[#161616] object-cover"
                src={`https://maps.googleapis.com/maps/api/staticmap?size=600x260&scale=2&markers=color:red|label:L|${lostGrid.gridLat},${lostGrid.gridLng}&markers=color:green|label:F|${foundGrid.gridLat},${foundGrid.gridLng}&key=${encodeURIComponent(integrations.googleMapsApiKey || '')}`}
              />
            </div>
          ) : (
            <div className="border-2 border-[#161616] bg-[#FFF8E7] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold rc-mono text-[#4C4940]">
                <span>SCHEMATIC VISUALIZATION (NOT A LIVE MAP TILE)</span>
                <span>{distanceLabel.toUpperCase()}</span>
              </div>
              <svg
                viewBox="0 0 320 175"
                className="w-full h-auto border border-[#161616] bg-[#FFFFFF]"
                role="img"
                aria-label={`Schematic distance radar showing ${distanceLabel} between ${lostArea} and ${foundArea}`}
              >
                {/* Concentric Radar Rings */}
                <circle cx="160" cy="88" r="72" fill="none" stroke="#E5DEC9" strokeWidth="1.5" strokeDasharray="4 4" />
                <circle cx="160" cy="88" r="46" fill="none" stroke="#E5DEC9" strokeWidth="1.5" strokeDasharray="4 4" />
                <line x1="16" y1="88" x2="304" y2="88" stroke="#EFE9D6" strokeWidth="1" />
                <line x1="160" y1="12" x2="160" y2="164" stroke="#EFE9D6" strokeWidth="1" />

                {/* Uncertainty Halos */}
                <circle cx={lostPt.x} cy={lostPt.y} r="26" fill="#FF5722" fillOpacity="0.14" stroke="#FF5722" strokeDasharray="3 3" />
                <circle cx={foundPt.x} cy={foundPt.y} r="26" fill="#1947FF" fillOpacity="0.14" stroke="#1947FF" strokeDasharray="3 3" />

                {/* Haversine Vector */}
                <line
                  x1={lostPt.x}
                  y1={lostPt.y}
                  x2={foundPt.x}
                  y2={foundPt.y}
                  stroke="#161616"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />

                {/* Lost & Found Markers */}
                <circle cx={lostPt.x} cy={lostPt.y} r="10" fill="#FF5722" stroke="#161616" strokeWidth="2.5" />
                <text x={lostPt.x} y={lostPt.y + 3.5} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#FFFFFF" fontFamily="monospace">L</text>

                <circle cx={foundPt.x} cy={foundPt.y} r="10" fill="#C6FF38" stroke="#161616" strokeWidth="2.5" />
                <text x={foundPt.x} y={foundPt.y + 3.5} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#161616" fontFamily="monospace">F</text>

                {/* Distance Badge */}
                <rect x="116" y="142" width="88" height="22" rx="3" fill="#FFD600" stroke="#161616" strokeWidth="1.8" />
                <text x="160" y="156" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#161616" fontFamily="monospace">
                  {match.distanceKm !== null ? `${match.distanceKm.toFixed(2)} KM` : 'TEXT ZONE'}
                </text>
              </svg>
            </div>
          )}
        </div>

        {/* Accessible Text & Geographic Evidence Readout */}
        <dl className="flex flex-col justify-between gap-2.5 lg:col-span-5">
          <div className="border border-[#161616] bg-[#FFF8E7] p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold rc-mono text-[#161616]">
              <MapPin className="h-3.5 w-3.5 text-[#B72D00]" aria-hidden="true" />
              APPROXIMATE LOST AREA
            </dt>
            <dd className="mt-1 text-sm font-bold">{lostArea}</dd>
          </div>
          <div className="border border-[#161616] bg-[#FFF8E7] p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold rc-mono text-[#1947FF]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              APPROXIMATE FOUND AREA
            </dt>
            <dd className="mt-1 text-sm font-bold">{foundArea}</dd>
          </div>
          <div className="border border-[#161616] bg-[#FFFFFF] p-3 text-xs leading-relaxed">
            <dt className="font-bold rc-mono uppercase">Geographic Evidence &amp; Uncertainty</dt>
            <dd className="mt-1 text-[#4C4940]">
              <strong>Distance:</strong> {distanceLabel}.{' '}
              <strong>Uncertainty radius:</strong> ~{lost?.approximateArea.uncertaintyKm ?? 2} km.{' '}
              {match.evidence.find((e) => e.key === 'location')?.explanation}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
