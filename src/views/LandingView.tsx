import React from 'react';
import { HeroSection } from '@/components/HeroSection';
import { ScrollStorySection } from '@/components/ScrollStorySection';
import { useRevealRef } from '@/hooks/useScrollEffects';
import { ArrowUpRight, Compass, Fingerprint, Lock, Play, ShieldCheck } from 'lucide-react';

interface LandingViewProps {
  onNavigate: (route: string) => void;
  onQuickReport: (mode: 'lost' | 'found', initialQuery: string) => void;
  onStartDemo: () => void;
  busy?: boolean;
}

export function LandingView({
  onNavigate,
  onQuickReport,
  onStartDemo,
  busy,
}: LandingViewProps) {
  const bentoReveal = useRevealRef<HTMLDivElement>();
  const bottomReveal = useRevealRef<HTMLDivElement>();

  return (
    <div id="landing-content">
      <HeroSection
        onNavigate={onNavigate}
        onQuickReport={onQuickReport}
        onStartDemo={onStartDemo}
        busy={busy}
      />

      {/* Smooth Continuous Marquee Strip */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-y-2 border-[#161616] bg-[#FFD600] py-2.5"
      >
        <div className="rc-marquee-track gap-10 text-xs font-bold uppercase tracking-widest rc-mono">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span>✦ MULTIMODAL ITEM DNA</span>
              <span>✳ EXPLAINABLE DETECTIVE WALL</span>
              <span>✦ PRIVACY-FIRST VERIFICATION</span>
              <span>✳ SINGLE-USE RECOVERY CODES</span>
              <span>✦ HAVERSINE RECOVERY RADAR</span>
              <span>✳ ZERO PRIVATE DATA LEAKS</span>
            </div>
          ))}
        </div>
      </div>

      <ScrollStorySection />

      {/* Modern Asymmetric Feature Bento Showcase */}
      <section
        aria-labelledby="bento-heading"
        className="mx-auto max-w-[1320px] px-4 py-16 sm:px-8 sm:py-24"
      >
        <div
          ref={bentoReveal.ref}
          className={`rc-reveal ${bentoReveal.visible ? 'is-visible' : ''} space-y-10`}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="rc-pill bg-[#C6FF38] text-[#161616]">
                AGENCY CAPABILITIES // EXPLAINABLE BY DESIGN
              </span>
              <h2 id="bento-heading" className="mt-3 text-3xl font-bold sm:text-5xl">
                Not a chatbot. An autonomous investigation desk.
              </h2>
            </div>
            <button
              type="button"
              onClick={onStartDemo}
              disabled={busy}
              className="rc-btn rc-btn-dark text-sm"
            >
              Launch Live Detective Demo
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Card 1: Detective Wall */}
            <article className="rc-card rc-card-interactive bg-[#FFD600] p-6 sm:p-7 md:col-span-7 border-2 border-[#161616]">
              <div className="flex items-center justify-between">
                <span className="rc-pill bg-[#FFFFFF] text-[#161616]">
                  01 / THE LIVE DETECTIVE WALL
                </span>
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-2xl font-bold">
                Every match is dissected into weighted evidence threads.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#161616]">
                Visual cues (35%), public description (25%), Haversine proximity (15%), timeline
                plausibility (15%), and distinctive attributes (10%). Missing signals stay 0 without
                inflating scores, and contradictions apply explicit penalties.
              </p>

              {/* Visual Weight Bar */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3.5 w-full overflow-hidden rounded-full border-2 border-[#161616] bg-[#FFFFFF]">
                  <div className="bg-[#1947FF]" style={{ width: '35%' }} title="Visual 35%" />
                  <div className="bg-[#C6FF38]" style={{ width: '25%' }} title="Description 25%" />
                  <div className="bg-[#FF5722]" style={{ width: '15%' }} title="Location 15%" />
                  <div className="bg-[#161616]" style={{ width: '15%' }} title="Time 15%" />
                  <div className="bg-[#FFF8E7]" style={{ width: '10%' }} title="Attributes 10%" />
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold rc-mono">
                  <span className="rounded-full border border-[#161616] bg-[#FFFFFF] px-2.5 py-0.5">
                    85–100 STRONG
                  </span>
                  <span className="rounded-full border border-[#161616] bg-[#FFF8E7] px-2.5 py-0.5">
                    65–84 POSSIBLE
                  </span>
                  <span className="rounded-full border border-[#161616] bg-[#FFFFFF] px-2.5 py-0.5">
                    &lt;65 LOW PRIORITY
                  </span>
                </div>
              </div>
            </article>

            {/* Card 2: Item DNA */}
            <article className="rc-card rc-card-interactive bg-[#FFFFFF] p-6 sm:p-7 md:col-span-5">
              <div className="flex items-center justify-between">
                <span className="rc-pill bg-[#C6FF38] text-[#161616]">02 / ITEM DNA</span>
                <Fingerprint className="h-6 w-6 text-[#1947FF]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-2xl font-bold">Structured physical identity.</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#524E44]">
                Gemini Vision extracts category, brand, palette, material, shape, markings, visible
                wear, and accessories into a strict Zod-validated Item DNA fingerprint — cleanly
                separating observed traits from uncertain attributes.
              </p>
            </article>

            {/* Card 3: Recovery Radar */}
            <article className="rc-card rc-card-interactive bg-[#FFFFFF] p-6 sm:p-7 md:col-span-5">
              <div className="flex items-center justify-between">
                <span className="rc-pill bg-[#1947FF] text-[#FFFFFF]">03 / RECOVERY RADAR</span>
                <Compass className="h-6 w-6 text-[#B72D00]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-2xl font-bold">Approximate zones, zero tracking leaks.</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#524E44]">
                Distances are calculated with real Haversine geometry while public listings quantize
                coordinates to ~500m grid buckets so private addresses stay protected.
              </p>
            </article>

            {/* Card 4: Security */}
            <article className="rc-card rc-card-interactive bg-[#161616] text-[#FFF8E7] p-6 sm:p-7 md:col-span-7 border-2 border-[#161616]">
              <div className="flex items-center justify-between">
                <span className="rc-pill border-[#FFF8E7] bg-[#FF5722] text-[#161616]">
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
                manual finder confirmation and close with an HMAC-hashed, expiring 8-digit code.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Bottom Return Desk Callout */}
      <section className="border-t-2 border-[#161616] bg-[#FFD600] py-14">
        <div
          ref={bottomReveal.ref}
          className={`rc-reveal ${bottomReveal.visible ? 'is-visible' : ''} mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 px-4 sm:px-8 lg:flex-row lg:items-center`}
        >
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
