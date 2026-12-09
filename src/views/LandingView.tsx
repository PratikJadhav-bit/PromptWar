import React from 'react';
import { HeroSection } from '@/components/HeroSection';
import { ScrollStorySection } from '@/components/ScrollStorySection';
import { ArrowUpRight, Compass, Fingerprint, Lock, Play, ShieldCheck } from 'lucide-react';

interface LandingViewProps {
  onNavigate: (route: string) => void;
  onStartDemo: () => void;
  busy?: boolean;
}

export function LandingView({ onNavigate, onStartDemo, busy }: LandingViewProps) {
  return (
    <div id="landing-content">
      <HeroSection onNavigate={onNavigate} onStartDemo={onStartDemo} busy={busy} />

      {/* Editorial Agency Ticker Strip */}
      <div
        aria-hidden="true"
        className="border-y-2 border-[#161616] bg-[#FFD600] py-2.5 overflow-hidden"
      >
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 text-xs font-bold uppercase tracking-widest rc-mono sm:px-8">
          <span>✦ MULTIMODAL ITEM DNA</span>
          <span>✳ EXPLAINABLE DETECTIVE WALL</span>
          <span>✦ PRIVACY-FIRST VERIFICATION</span>
          <span>✳ SINGLE-USE RECOVERY CODES</span>
        </div>
      </div>

      <ScrollStorySection />

      {/* Asymmetric Feature Bento Showcase */}
      <section
        aria-labelledby="bento-heading"
        className="mx-auto max-w-[1320px] px-4 py-14 sm:px-8 sm:py-20"
      >
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block border-2 border-[#161616] bg-[#C6FF38] px-2.5 py-1 text-xs font-bold rc-mono">
              AGENCY CAPABILITIES // EXPLAINABLE BY DESIGN
            </span>
            <h2 id="bento-heading" className="mt-3 text-3xl font-bold sm:text-5xl">
              Not a chatbot. An autonomous investigation desk.
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <article className="rc-card bg-[#FFD600] p-6 md:col-span-7">
            <div className="flex items-center justify-between">
              <span className="border-2 border-[#161616] bg-[#FFFFFF] px-2 py-0.5 text-xs font-bold rc-mono">
                01 / THE LIVE DETECTIVE WALL
              </span>
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-2xl font-bold">
              Every match is dissected into weighted evidence threads.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#161616]">
              Visual cues (35%), public description (25%), Haversine proximity (15%), timeline
              plausibility (15%), and distinctive attributes (10%). Missing signals stay unscored
              without inflating confidence, and contradictions apply explicit penalties.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-bold rc-mono">
              <div className="border-2 border-[#161616] bg-[#FFFFFF] p-2">85–100 STRONG</div>
              <div className="border-2 border-[#161616] bg-[#FFF8E7] p-2">65–84 POSSIBLE</div>
              <div className="border-2 border-[#161616] bg-[#FFFFFF] p-2">&lt;65 LOW PRIORITY</div>
            </div>
          </article>

          <article className="rc-card bg-[#FFFFFF] p-6 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="border-2 border-[#161616] bg-[#C6FF38] px-2 py-0.5 text-xs font-bold rc-mono">
                02 / ITEM DNA
              </span>
              <Fingerprint className="h-6 w-6 text-[#1947FF]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-2xl font-bold">Structured physical identity.</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4C4940]">
              Gemini Vision extracts category, brand, palette, material, shape, markings, visible
              wear, and accessories into a strict Zod-validated Item DNA fingerprint — cleanly
              separating observed traits from uncertain attributes.
            </p>
          </article>

          <article className="rc-card bg-[#FFFFFF] p-6 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="border-2 border-[#161616] bg-[#1947FF] text-[#FFFFFF] px-2 py-0.5 text-xs font-bold rc-mono">
                03 / RECOVERY RADAR
              </span>
              <Compass className="h-6 w-6 text-[#FF5722]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-2xl font-bold">Approximate zones, zero tracking leaks.</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4C4940]">
              Distances are calculated with real Haversine geometry while public views quantize
              coordinates to ~500m grid buckets so private addresses are never exposed.
            </p>
          </article>

          <article className="rc-card bg-[#161616] text-[#FFF8E7] p-6 md:col-span-7">
            <div className="flex items-center justify-between">
              <span className="border-2 border-[#FFF8E7] bg-[#FF5722] text-[#161616] px-2 py-0.5 text-xs font-bold rc-mono">
                04 / SECURITY &amp; PRIVACY BY DEFAULT
              </span>
              <Lock className="h-6 w-6 text-[#FFD600]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-2xl font-bold text-[#FFF8E7]">
              Private evidence never touches public listings or AI match prompts.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#FFF8E7]/85">
              Finder clues are stored separately with deny-by-default access. Images are
              signature-checked and re-encoded to strip EXIF metadata. Ownership claims require
              finder confirmation and close with an HMAC-hashed, expiring 8-digit handover code.
            </p>
          </article>
        </div>
      </section>

      {/* Bottom Return Desk Callout */}
      <section className="border-t-2 border-[#161616] bg-[#FFD600] py-14">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 px-4 sm:px-8 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-bold rc-mono">READY TO INVESTIGATE?</p>
            <h2 className="mt-1 text-3xl font-bold sm:text-5xl">
              Every lost item has a story. Let&apos;s give it a happy ending.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={onStartDemo}
              className="rc-btn rc-btn-paper text-base"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Try 90s AI Detective Demo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lost')}
              className="rc-btn rc-btn-primary text-base"
            >
              Open a Lost Case
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
