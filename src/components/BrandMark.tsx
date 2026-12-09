import React from 'react';

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="RECLAIM AI magnifying glass, fingerprint, location pin, and recovery checkmark emblem"
      className="shrink-0"
    >
      <rect x="2" y="2" width="60" height="60" rx="8" fill="#FFD600" stroke="#161616" strokeWidth="4" />
      {/* Magnifying lens + location pin contour */}
      <path
        d="M28 11c-9.4 0-17 7.6-17 17 0 11.4 17 24 17 24s17-12.6 17-24c0-9.4-7.6-17-17-17Z"
        fill="#FFF8E7"
        stroke="#161616"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Fingerprint ridges inside lens */}
      <path
        d="M20.5 27.5c1.5-4.5 13.5-4.5 15 0M22.5 31.5c2-3 9-3 11 0M25.5 35.5c1-1.5 4-1.5 5 0"
        fill="none"
        stroke="#1947FF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Magnifying glass handle */}
      <path d="M40 40l12 12" stroke="#161616" strokeWidth="5.5" strokeLinecap="round" />
      {/* Recovery Checkmark Seal */}
      <circle cx="49" cy="16" r="10" fill="#C6FF38" stroke="#161616" strokeWidth="3" />
      <path
        d="M44.5 16.2l3 3 6-6"
        fill="none"
        stroke="#161616"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
