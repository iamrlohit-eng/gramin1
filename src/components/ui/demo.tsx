import React from 'react';
import { ArrowRight, Landmark, Mic, ShieldCheck } from 'lucide-react';
import { SplineScene } from '@/src/components/ui/splite';
import { Card } from '@/src/components/ui/card';
import { Spotlight } from '@/src/components/ui/spotlight';

interface SplineSceneBasicProps {
  title?: string;
  subtitle?: string;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export function SplineSceneBasic({
  title = 'GraminArtha AI',
  subtitle = 'Turn your village business skill into a bank-ready loan report and subsidy plan in English, Kannada, and Hindi.',
  primaryCtaLabel = 'Enter Overview',
  secondaryCtaLabel = 'Open Loan Advisor',
  onPrimaryAction,
  onSecondaryAction,
}: SplineSceneBasicProps) {
  return (
    <Card className="w-full min-h-[540px] lg:h-[600px] rounded-[28px] lg:rounded-[38px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] relative overflow-hidden shadow-[0_24px_60px_-24px_rgba(20,40,60,0.28)]">
      {/* Layered Meadow SVG Hills matching Overview Color Grading */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-white/40 blur-3xl" />
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-52 w-full sm:h-68 lg:h-76"
        >
          <path
            d="M0,190 C280,120 520,220 820,165 C1080,118 1280,150 1440,185 L1440,360 L0,360 Z"
            fill="#88a66e"
            fillOpacity="0.65"
          />
          <path
            d="M0,235 C340,175 680,275 1040,210 C1220,178 1350,200 1440,220 L1440,360 L0,360 Z"
            fill="#627e4a"
          />
          <path
            d="M0,285 C380,250 760,315 1140,268 C1300,248 1390,262 1440,274 L1440,360 L0,360 Z"
            fill="#4d6839"
          />
        </svg>
      </div>

      <Spotlight
        className="-top-40 left-0 md:left-60 md:-top-20 from-white/75 via-[#dcecf5]/50 to-transparent"
        fill="white"
        size={300}
      />

      <div className="relative z-10 flex h-full flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:p-10">
        {/* Left frosted editorial panel matching Overview & Login aesthetics */}
        <div className="flex-1 rounded-[24px] border border-white/90 bg-white/85 p-6 sm:p-8 lg:p-10 shadow-[0_20px_50px_-24px_rgba(20,40,60,0.25)] backdrop-blur-xl flex flex-col justify-center">
          <div className="inline-flex w-fit items-center gap-2 rounded bg-[#627e4a]/10 border border-[#627e4a]/25 px-3 py-1 text-[11px] font-semibold text-[#4d6839]">
            <Landmark className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
            <span>Hyper-Local Rural Credit Readiness</span>
          </div>

          <h1 className="mt-5 font-editorial text-4xl sm:text-5xl lg:text-6xl font-normal tracking-[-0.03em] text-[#111]">
            {title}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-700 max-w-lg leading-relaxed">
            {subtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-[#4d6839]">
            <span className="inline-flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
              EN · ಕನ್ನಡ · हिंदी Voice
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
              PMEGP · PM Vishwakarma · PMFME · Mudra
            </span>
          </div>

          {(onPrimaryAction || onSecondaryAction) && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {onPrimaryAction && (
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a]"
                >
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              {onSecondaryAction && (
                <button
                  type="button"
                  onClick={onSecondaryAction}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[9px] border border-[#627e4a]/30 bg-white px-5 py-3 text-sm font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a] hover:text-white cursor-pointer"
                >
                  {secondaryCtaLabel}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right 3D Spline interactive showcase inside harmonized deep-meadow stage */}
        <div className="flex-1 relative min-h-[300px] lg:h-full rounded-[24px] overflow-hidden border border-white/70 bg-gradient-to-b from-[#23321e] via-[#1c2818] to-[#131b10] shadow-inner">
          <SplineScene
            scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
            className="w-full h-full"
          />
        </div>
      </div>
    </Card>
  );
}
