import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Calculator, Landmark, Lock, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { language } = useLanguage();

  const subtitle =
    language === 'kn'
      ? 'ಗ್ರಾಮೀಣ ಸಣ್ಣ ಉದ್ಯಮಿಗಳು, ಸ್ವ-ಸಹಾಯ ಗುಂಪುಗಳು ಮತ್ತು CSC / ಗ್ರಾಮ್ ಒನ್ ಕೇಂದ್ರಗಳಿಗಾಗಿ ನಿರ್ಮಿಸಲಾದ ಸ್ವತಂತ್ರ ಬ್ಯಾಂಕ್-ಯೋಗ್ಯ DPR ಮತ್ತು ಸಾಲ ಸಿದ್ಧತೆ ವೇದಿಕೆ.'
      : language === 'hi'
        ? 'ग्रामीण सूक्ष्म उद्यमियों, स्वयं सहायता समूहों और CSC / ग्राम वन केंद्रों के लिए निर्मित स्वतंत्र बैंक-योग्य DPR और ऋण तैयारी मंच।'
        : 'An independent financial-readiness studio built for rural micro-entrepreneurs, self-help groups, and Gram One / CSC centres across India.';

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
        <section className="relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] p-6 sm:p-8">
          <div className="relative z-10 rounded-[18px] border border-white/85 bg-white/88 p-6 backdrop-blur-md">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
              <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>About GraminArtha AI</span>
            </div>
            <h1 className="font-editorial mt-3 text-3xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl">
              Clear Banking Numbers for Rural Micro-Enterprises
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">{subtitle}</p>
          </div>
        </section>

        <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#141414]">Why GraminArtha AI Exists</h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Skilled rural entrepreneurs—tailors, dairy farmers, millet millers, cold-pressed oil
            processors, and village artisans—often struggle to get bank loans sanctioned not because
            their business lacks demand, but because preparing a structured Detailed Project Report
            (DPR) with CapEx, working capital, EMI schedules, and Debt Service Coverage Ratio
            (DSCR) typically costs thousands of rupees or takes weeks of paperwork.
          </p>
          <p className="text-sm leading-relaxed text-slate-700">
            GraminArtha AI bridges that gap in English, Kannada, and Hindi. Users can speak or type
            their business plan, select their district and budget, and generate an A4 bank-ready
            project report formatted for Public Sector Banks, Regional Rural Banks (RRBs), KVIC /
            PMEGP portals, and JanSamarth / PM Mudra applications.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-[20px] border border-slate-200/80 bg-[#fafafa] p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#627e4a] text-white">
              <Calculator className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold text-[#141414]">
              Deterministic Financial Engine
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              All project costs, promoter margins, net bank loans, reducing-balance EMIs, 12-month
              cash flows, break-even capacities, and DSCR ratios are computed using strict
              server-side financial formulas rather than unverified guesses.
            </p>
          </article>

          <article className="rounded-[20px] border border-slate-200/80 bg-[#fafafa] p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e1e1e] text-white">
              <ShieldCheck className="h-4 w-4 text-[#a5c18d]" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold text-[#141414]">
              Scheme Rule Matching
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Projects are mapped against public eligibility norms for PM Mudra Yojana (Shishu &amp;
              Kishor), PMEGP (15%–35% margin money subsidy), PM Vishwakarma (5% artisan credit),
              PMFME (35% food-processing grant), and Karnataka Udyogini.
            </p>
          </article>

          <article className="rounded-[20px] border border-slate-200/80 bg-[#fafafa] p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e1e1e] text-white">
              <Lock className="h-4 w-4 text-[#a5c18d]" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold text-[#141414]">
              Device-Only Personal Privacy
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Applicant names and mobile numbers stay strictly inside your browser&apos;s local
              sessionStorage to personalize your printable PDF and are excluded from DPR calculation
              APIs.
            </p>
          </article>

          <article className="rounded-[20px] border border-slate-200/80 bg-[#fafafa] p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#627e4a] text-white">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold text-[#141414]">
              SHA-256 Tamper Verification
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Every compiled DPR includes a scannable QR code and SHA-256 audit seal so bank
              officers can verify report integrity at our public{' '}
              <Link to="/verify" className="font-semibold text-[#4d6839] underline">
                Verification Registry
              </Link>
              .
            </p>
          </article>
        </section>

        <section className="rounded-[24px] border border-amber-200/80 bg-amber-50/70 p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold text-amber-950">
            Independent Advisory Notice
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
            GraminArtha AI is an independent financial planning and DPR preparation tool. We are
            not a bank, NBFC, or official government ministry portal. Final loan sanction, interest
            rates, and subsidy disbursement are subject to bank appraisal and official scheme portals
            such as JanSamarth and KVIC PMEGP.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/advisor"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[9px] bg-[#1e1e1e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4d6839]"
            >
              <span>Open Loan Advisor</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-[40px] items-center rounded-[9px] border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Contact Support Desk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};
