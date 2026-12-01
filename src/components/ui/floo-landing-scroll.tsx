import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Download,
  FileCheck2,
  Landmark,
  Lock,
  LogOut,
  MessageCircle,
  Mic,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageCode } from '../../types/dpr';
import SqueezeCarouselDemo from './carousel-squeeze-demo';
import { Skiper39 } from './skiper39';

export interface FlooLandingScrollProps {
  className?: string;
}

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिंदी' },
];

type TabKey = 'voice' | 'subsidy' | 'cashflow' | 'export';

export function FlooLandingScroll({ className = '' }: FlooLandingScrollProps) {
  const { language, setLanguage, t } = useLanguage();
  const { isAuthenticated: signedIn, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('voice');
  const [userSelectedTab, setUserSelectedTab] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  // Subtle auto-advance through the 4 story tabs until the user clicks one
  useEffect(() => {
    if (userSelectedTab) return;
    const order: TabKey[] = ['voice', 'subsidy', 'cashflow', 'export'];
    const timer = window.setInterval(() => {
      setActiveTab((prev) => {
        const nextIdx = (order.indexOf(prev) + 1) % order.length;
        return order[nextIdx];
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [userSelectedTab]);

  const handleTabClick = (key: TabKey) => {
    setUserSelectedTab(true);
    setActiveTab(key);
  };

  const tabs: {
    key: TabKey;
    title: string;
    sub: string;
    heading: string;
    desc: string;
    ctaLabel: string;
    ctaTo: string;
  }[] = [
    {
      key: 'voice',
      title: t.tabVoiceTitle,
      sub: t.tabVoiceSub,
      heading: t.step1Title.replace(/^1\.\s*/, ''),
      desc: t.step1Desc,
      ctaLabel: t.navAdvisor,
      ctaTo: '/advisor',
    },
    {
      key: 'subsidy',
      title: t.tabSubsidyTitle,
      sub: t.tabSubsidySub,
      heading: t.step2Title.replace(/^2\.\s*/, ''),
      desc: t.step2Desc,
      ctaLabel: t.heroPrimaryCta,
      ctaTo: '/login',
    },
    {
      key: 'cashflow',
      title: t.tabCashflowTitle,
      sub: t.tabCashflowSub,
      heading: t.tabCashflowTitle,
      desc: t.tabCashflowDesc,
      ctaLabel: t.heroSecondaryCta,
      ctaTo: '/report/sample',
    },
    {
      key: 'export',
      title: t.tabExportTitle,
      sub: t.tabExportSub,
      heading: t.step3Title.replace(/^3\.\s*/, ''),
      desc: t.tabExportDesc,
      ctaLabel: t.heroSecondaryCta,
      ctaTo: '/report/sample',
    },
  ];

  const currentTab = tabs.find((item) => item.key === activeTab) || tabs[0];

  return (
    <div className={`min-h-screen bg-[#fdfdfd] text-[#141414] ${className}`}>
      <div className="mx-auto max-w-[1440px] p-3 sm:p-4 space-y-4">
        {/* HERO STAGE: Rounded daytime sky + meadow frame */}
        <section className="relative overflow-hidden rounded-[28px] lg:rounded-[38px] bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] border border-slate-200/50">
          {/* Atmospheric Sunlight & Meadow SVG Background (pointer-events-none, behind content) */}
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
            <div className="absolute -top-24 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-white/35 blur-3xl" />
            <svg
              viewBox="0 0 1440 360"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 h-56 w-full sm:h-72 lg:h-80"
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

          {/* Floating Hero Top Bar — Clean flex layout, zero overlap */}
          <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 px-5 pt-5 sm:px-9 sm:pt-7">
            {/* Left: Single-line Brand Wordmark (links back to 3D Intro) */}
            <Link
              to="/intro"
              title="View 3D Intro"
              className="flex items-center gap-2.5 text-[#121212] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0b0b0f] text-white shadow-xs">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight text-[#121212]">
                {t.brandName}
              </span>
            </Link>

            {/* Center: Floating White Dock with Nav Links + Language Switcher */}
            <div className="order-3 flex w-full flex-wrap items-center justify-center gap-1.5 rounded-[13px] bg-white/95 p-1.5 shadow-xs lg:order-2 lg:w-auto">
              <nav aria-label="Primary navigation" className="flex items-center gap-1">
                <Link
                  to="/overview"
                  className="rounded-[9px] bg-[#1b1b1b] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  {t.navHome}
                </Link>
                <Link
                  to="/yojanas"
                  className="rounded-[9px] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#f3f3ef] whitespace-nowrap shrink-0"
                >
                  {t.navYojanas}
                </Link>
                {signedIn ? (
                  <>
                    <Link
                      to="/advisor"
                      className="rounded-[9px] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#f3f3ef] whitespace-nowrap shrink-0"
                    >
                      {t.navAdvisor}
                    </Link>
                    <Link
                      to="/report/sample"
                      className="rounded-[9px] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#f3f3ef] whitespace-nowrap shrink-0"
                    >
                      {t.navSampleReport}
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="rounded-[9px] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#f3f3ef] whitespace-nowrap shrink-0"
                  >
                    {t.navLogin}
                  </Link>
                )}
              </nav>

              <span className="hidden sm:block h-4 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

              <div role="group" aria-label="Language selector" className="flex items-center gap-0.5">
                {LANGUAGES.map((item) => {
                  const active = language === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLanguage(item.code)}
                      aria-pressed={active}
                      className={`rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#627e4a] text-white'
                          : 'text-slate-600 hover:bg-[#f3f3ef] hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Clean White Action Button */}
            {signedIn ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="order-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] bg-white px-4 py-2 text-xs font-semibold text-[#151515] shadow-xs transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer lg:order-3"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.signOutBtn}</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="order-2 inline-flex min-h-[42px] items-center justify-center rounded-[8px] bg-white px-4 py-2 text-xs font-semibold text-[#151515] shadow-xs transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 lg:order-3"
              >
                {t.ctaStartPlan}
              </Link>
            )}
          </header>

          {/* Hero Center Typography + CTA + Rising Preview Canvas Card */}
          <div className="relative z-10 flex flex-col items-center px-4 pt-10 pb-8 text-center sm:px-8 sm:pt-14 sm:pb-12">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 rounded bg-white/95 px-3 py-1.5 text-[11px] font-medium text-[#161616] shadow-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#627e4a] shrink-0" aria-hidden="true" />
              <span>{t.heroEyebrow}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-editorial mt-5 max-w-4xl text-4xl font-normal leading-[1.08] tracking-[-0.03em] text-[#111] sm:text-5xl lg:text-[64px] text-balance"
            >
              {t.heroHeadline}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-800 sm:text-base"
            >
              {t.heroSubheadline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <span>{t.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/report/sample"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[9px] bg-white/90 px-5 py-3 text-sm font-medium text-[#151515] transition-colors hover:bg-white whitespace-nowrap shrink-0"
              >
                {t.heroSecondaryCta}
              </Link>
            </motion.div>

            {/* Floating DPR Workspace Preview Card (Floo CRM card layout adapted cleanly in Grid — zero overlap) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 w-full max-w-4xl rounded-[24px] border border-white/90 bg-[#f4f5f5]/95 p-4 text-left shadow-[0_24px_60px_-24px_rgba(20,40,60,0.35)] backdrop-blur-md sm:p-6"
            >
              {/* Card Top Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="inline-flex items-center gap-2.5 rounded-full bg-white px-3 py-1.5 shadow-2xs">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b0b0f] text-white">
                    <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11px] font-semibold text-slate-900">{t.brandName}</p>
                    <p className="text-[10px] text-slate-500">Davangere · Karnataka</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-lg sm:text-xl tracking-tight text-slate-900">
                  <span className="text-slate-400">DPR:</span>
                  <span className="font-medium">Tailoring Unit</span>
                  <BadgeCheck className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                </div>
              </div>

              {/* Card Body Grid — Zero absolute overlapping */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {/* Left KPI Summary Sub-cards */}
                <div className="grid grid-cols-2 gap-3 md:col-span-5">
                  <div className="rounded-[12px] bg-[#fdfdfd] p-3.5 border border-slate-100">
                    <p className="text-[11px] text-slate-400">{t.kpiTotalCost}</p>
                    <p className="font-mono-nums mt-2 text-xl font-semibold text-[#627e4a] sm:text-2xl">
                      ₹80,000
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">CapEx + Working</p>
                  </div>

                  <div className="rounded-[12px] bg-[#fdfdfd] p-3.5 border border-slate-100">
                    <p className="text-[11px] text-slate-400">{t.kpiMonthlyProfit}</p>
                    <p className="font-mono-nums mt-2 text-xl font-semibold text-[#141414] sm:text-2xl">
                      ₹11,400
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">{t.kpiSafeEmi}: ₹1,980</p>
                  </div>

                  <div className="col-span-2 flex items-center justify-between rounded-[12px] bg-[#fdfdfd] px-3.5 py-3 border border-slate-100">
                    <div>
                      <p className="text-[11px] text-slate-400">{t.schemeSubsidyRate}</p>
                      <p className="font-mono-nums mt-0.5 text-lg font-semibold text-[#627e4a]">
                        30% · ₹24,000
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">{t.kpiBreakEven}</p>
                      <p className="font-mono-nums mt-0.5 text-lg font-semibold text-slate-900">
                        8 {t.monthsUnit}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Vernacular Flow Sub-card */}
                <div className="flex flex-col justify-between gap-2.5 rounded-[12px] bg-[#fdfdfd] p-4 border border-slate-100 md:col-span-7">
                  <div className="rounded-[9px] bg-[#f4f4f4] px-3.5 py-2.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-800">
                      <span>Lakshmamma · Women Entrepreneur</span>
                      <Mic className="h-3 w-3 text-[#627e4a]" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-slate-700">
                      “{t.ideaPlaceholder.replace(/^(Example:|ಉದಾಹರಣೆ:|उदाहरण:)\s*/i, '')}”
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-medium text-[#627e4a]">
                    <span>Karnataka Udyogini &amp; Mudra matched</span>
                    <span className="font-mono-nums text-slate-500">Net Loan: ₹52,000</span>
                  </div>

                  <div className="rounded-[9px] border border-emerald-100 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-emerald-900">{t.verifiedBadge}:</span>{' '}
                    {t.heroImageCaption}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2: SPLIT TWO-COLUMN EDITORIAL & GLASS SHOWCASE (Zero overlap, responsive grid) */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left Panel: 4 Interactive Tabs + Editorial Copy */}
          <div className="flex flex-col justify-between rounded-[28px] lg:rounded-[34px] border border-slate-200/80 bg-[#fafafa] p-6 sm:p-10 min-h-[460px] lg:min-h-[560px]">
            {/* Top 4-Tab Bar in CSS Grid — No hardcoded pixel left offsets */}
            <div className="grid grid-cols-2 gap-3 border-b border-slate-200 pb-4 sm:grid-cols-4">
              {tabs.map((tab) => {
                const active = tab.key === activeTab;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleTabClick(tab.key)}
                    aria-pressed={active}
                    className="group relative pb-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    <span
                      className={`block text-xs font-semibold transition-colors ${
                        active ? 'text-[#1a1a1a]' : 'text-slate-400 group-hover:text-slate-700'
                      }`}
                    >
                      {tab.title}
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-slate-500">
                      {tab.sub}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-[-17px] left-0 h-[2px] w-full transition-all duration-300 ${
                        active ? 'bg-[#627e4a]' : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Bottom Editorial Copy */}
            <div className="mt-12">
              <h2 className="font-editorial text-3xl font-normal leading-tight tracking-[-0.03em] text-[#111] sm:text-5xl text-balance">
                {currentTab.heading}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                {currentTab.desc}
              </p>
              <div className="mt-7">
                <Link
                  to={currentTab.ctaTo}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  <span>{currentTab.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Panel: Scenic Sky-Hill Backdrop + Frosted Glass Showcase */}
          <div className="relative flex items-center justify-center overflow-hidden rounded-[28px] lg:rounded-[34px] bg-gradient-to-b from-[#a8cde2] via-[#cbe2ee] to-[#7f9c67] p-6 sm:p-10 min-h-[460px] lg:min-h-[560px]">
            {/* Layered Hillside SVG Backdrop */}
            <svg
              viewBox="0 0 700 400"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-0 left-0 h-56 w-full"
              aria-hidden="true"
            >
              <path
                d="M0,210 C180,145 360,240 520,175 C610,140 660,160 700,180 L700,400 L0,400 Z"
                fill="#76935d"
              />
              <path
                d="M0,285 C220,240 440,320 700,260 L700,400 L0,400 Z"
                fill="#567241"
              />
            </svg>

            {/* Interactive Glass Card matching the Active Tab */}
            <div className="relative z-10 w-full max-w-md rounded-[24px] border border-white/80 bg-white/88 p-5 shadow-[0_20px_50px_-24px_rgba(20,40,60,0.35)] backdrop-blur-md sm:p-6">
              {activeTab === 'voice' && (
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#f9f9f9] p-1 border border-slate-100">
                    <span className="rounded-[6px] bg-[#1b1b1b] px-2.5 py-1 text-[11px] font-semibold text-white">
                      kn-IN
                    </span>
                    <span className="rounded-[6px] px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      hi-IN
                    </span>
                    <span className="rounded-[6px] px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      en-IN
                    </span>
                  </div>

                  <div className="rounded-[10px] bg-white p-3.5 border border-slate-100">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-800">
                      <span>Davangere · {t.catWomen}</span>
                      <Mic className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {t.ideaPlaceholder.replace(/^(Example:|ಉದಾಹರಣೆ:|उदाहरण:)\s*/i, '')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-medium text-[#627e4a]">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.piiPrivacyBadge}: {t.impactStat2Value}</span>
                  </div>
                </div>
              )}

              {activeTab === 'subsidy' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg bg-white p-3 border border-slate-100">
                      <Landmark className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                      <p className="mt-2 text-xs font-semibold text-slate-900">PM Mudra</p>
                      <p className="text-[11px] text-slate-500">Shishu &amp; Kishor</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 border border-slate-100">
                      <Building2 className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                      <p className="mt-2 text-xs font-semibold text-slate-900">PMEGP</p>
                      <p className="font-mono-nums text-[11px] text-slate-500">25% – 35%</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 border border-slate-100">
                      <ShieldCheck className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                      <p className="mt-2 text-xs font-semibold text-slate-900">Udyogini</p>
                      <p className="font-mono-nums text-[11px] text-slate-500">30% Women Grant</p>
                    </div>
                    <div className="rounded-lg bg-white p-3 border border-slate-100">
                      <Lock className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                      <p className="mt-2 text-xs font-semibold text-slate-900">Zero-PII</p>
                      <p className="text-[11px] text-slate-500">Device-only privacy</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#1e1e1e] px-4 py-2.5 text-xs text-white">
                    <span>{t.schemeNetLoan}</span>
                    <span className="font-mono-nums font-semibold">₹52,000</span>
                  </div>
                </div>
              )}

              {activeTab === 'cashflow' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{t.chartTitle}</p>
                      <p className="text-[11px] text-slate-500">Davangere · 36m Tenure</p>
                    </div>
                    <TrendingUp className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                  </div>
                  <div className="grid grid-cols-6 items-end gap-2 h-28 rounded-lg bg-white p-3 border border-slate-100">
                    {[42, 56, 68, 76, 86, 96].map((pct, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                        <div
                          className="w-full rounded-t bg-[#627e4a]"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="font-mono-nums text-[10px] text-slate-500">
                          M{idx * 2 + 2}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-700">
                    <span>{t.kpiSafeEmi}: <strong className="font-mono-nums">₹1,980/mo</strong></span>
                    <span className="font-mono-nums font-semibold text-[#627e4a]">
                      {t.kpiBreakEven}: 8m
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'export' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg bg-white p-3.5 border border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <FileCheck2 className="h-5 w-5 text-[#627e4a]" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{t.reportHeaderLabel}</p>
                        <p className="text-[11px] text-slate-500">{t.verifiedBadge}</p>
                      </div>
                    </div>
                    <BadgeCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="flex items-center justify-center gap-2 rounded-lg bg-[#1e1e1e] px-3 py-2.5 text-xs font-medium text-white">
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-white px-3 py-2.5 text-xs font-medium text-emerald-800">
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 3: CLEAN 3-STEP & SCHEME TRUST STRIP */}
        <section className="rounded-[28px] border border-slate-200/80 bg-white p-6 sm:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h2 className="font-editorial text-2xl font-normal tracking-tight text-[#111] sm:text-4xl text-balance">
                {t.stepsSectionTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{t.stepsSectionSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-[#fafafa] p-5">
                <p className="font-mono-nums text-xs font-semibold text-[#627e4a]">{t.impactStat1Value}</p>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900">{t.step1Title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{t.impactStat1Label}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#fafafa] p-5">
                <p className="font-mono-nums text-xs font-semibold text-[#627e4a]">{t.impactStat3Value}</p>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900">{t.step2Title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{t.impactStat3Label}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#fafafa] p-5">
                <p className="font-mono-nums text-xs font-semibold text-[#627e4a]">{t.impactStat2Value}</p>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900">{t.step3Title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{t.impactStat2Label}</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-semibold text-slate-800">{t.trustMudra}</span>
              <span aria-hidden="true">·</span>
              <span>{t.trustPmegp}</span>
              <span aria-hidden="true">·</span>
              <span>{t.trustUdyogini}</span>
            </div>
            <p>{t.footerPrivacyNote}</p>
          </div>
        </section>

        {/* SECTION 3.5: PHOTO LIBRARY (SqueezeCarousel Rural Enterprise Gallery) */}
        <section className="rounded-[28px] lg:rounded-[34px] border border-slate-200/80 bg-white p-6 sm:p-10">
          <SqueezeCarouselDemo />
        </section>

        {/* SECTION 4: WALKING CROWD CANVAS BAND (Skiper39 UI/UX — strictly below text, zero overlap) */}
        <section className="overflow-hidden rounded-[28px] lg:rounded-[34px] border border-slate-200/80 bg-white">
          <Skiper39 title={t.impactTitle} subtitle={t.impactSubtitle} />
        </section>

        {/* Quiet Footer */}
        <footer className="flex flex-col gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium text-slate-700">{t.footerTagline}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/yojanas" className="hover:text-slate-900 whitespace-nowrap">
              {t.navYojanas}
            </Link>
            <Link to="/advisor" className="hover:text-slate-900 whitespace-nowrap">
              {t.navAdvisor}
            </Link>
            <Link to="/verify" className="hover:text-slate-900 whitespace-nowrap">
              Verify Seal
            </Link>
            <Link to="/about" className="hover:text-slate-900 whitespace-nowrap">
              About
            </Link>
            <Link to="/contact" className="hover:text-slate-900 whitespace-nowrap">
              Contact
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 whitespace-nowrap">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-slate-900 whitespace-nowrap">
              Terms
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default FlooLandingScroll;
