import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Landmark } from 'lucide-react';
import { SplineSceneBasic } from '@/src/components/ui/demo';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode } from '../types/dpr';

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिंदी' },
];

const INTRO_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    enterOverview: string;
    startAdvisor: string;
    skipIntro: string;
    hint: string;
  }
> = {
  en: {
    title: 'GraminArtha AI',
    subtitle:
      'Turn your rural business skill into a bank-ready loan report, government subsidy match, and 12-month cash flow plan in 2 minutes.',
    enterOverview: 'Enter Overview',
    startAdvisor: 'Open Loan Advisor',
    skipIntro: 'Skip to Overview',
    hint: 'Move cursor or drag the 3D showcase to explore · Powered for Rural India',
  },
  kn: {
    title: 'ಗ್ರಾಮೀಣಅರ್ಥ AI',
    subtitle:
      'ನಿಮ್ಮ ಗ್ರಾಮೀಣ ವ್ಯಾಪಾರ ಕಲ್ಪನೆಯನ್ನು 2 ನಿಮಿಷಗಳಲ್ಲಿ ಬ್ಯಾಂಕ್-ಸಿದ್ಧ ಸಾಲ ವರದಿ, ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ಹೊಂದಾಣಿಕೆ ಮತ್ತು 12-ತಿಂಗಳ ನಗದು ಯೋಜನೆಯನ್ನಾಗಿ ಪರಿವರ್ತಿಸಿ.',
    enterOverview: 'ಮುಖಪುಟಕ್ಕೆ ಪ್ರವೇಶಿಸಿ',
    startAdvisor: 'ಸಾಲ ಸಲಹೆಗಾರ ತೆರೆಯಿರಿ',
    skipIntro: 'ಮುಖಪುಟಕ್ಕೆ ತೆರಳಿ',
    hint: '3D ಮಾದರಿಯನ್ನು ತಿರುಗಿಸಿ ನೋಡಿ · ಗ್ರಾಮೀಣ ಉದ್ಯಮಿಗಳಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
  },
  hi: {
    title: 'ग्रामीणअर्थ AI',
    subtitle:
      'अपने ग्रामीण व्यवसाय विचार को 2 मिनट में बैंक-तैयार ऋण रिपोर्ट, सरकारी सब्सिडी मिलान और 12-माह नकदी योजना में बदलें।',
    enterOverview: 'ओवरव्यू में प्रवेश करें',
    startAdvisor: 'ऋण सलाहकार खोलें',
    skipIntro: 'सीधे ओवरव्यू पर जाएं',
    hint: '3D दृश्य को घुमाने के लिए माउस ले जाएं · ग्रामीण भारत के लिए निर्मित',
  },
};

export const IntroPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const copy = INTRO_COPY[language];

  const handleEnterOverview = () => {
    try {
      window.sessionStorage.setItem('graminartha_intro_seen', '1');
    } catch {
      // Ignore storage error
    }
    navigate('/overview');
  };

  const handleOpenAdvisor = () => {
    try {
      window.sessionStorage.setItem('graminartha_intro_seen', '1');
    } catch {
      // Ignore storage error
    }
    navigate('/advisor');
  };

  return (
    <div className="min-h-screen bg-[#fdfdfd] text-[#141414] flex flex-col justify-between px-4 py-5 sm:px-8 lg:px-12 lg:py-6">
      {/* Top minimal bar matching Overview paper surface */}
      <header className="mx-auto flex w-full max-w-[1408px] flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0b0b0f] text-white shadow-xs">
            <Landmark className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#121212]">
            {t.brandName}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center rounded-[12px] border border-slate-200 bg-[#f4f5f5] p-1"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  aria-pressed={active}
                  className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#627e4a] text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleEnterOverview}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#151515] shadow-xs transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <span>{copy.skipIntro}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Interactive 3D Spline + Overview Sky-to-Meadow Showcase */}
      <main className="mx-auto my-auto w-full max-w-[1408px] py-4">
        <SplineSceneBasic
          title={copy.title}
          subtitle={copy.subtitle}
          primaryCtaLabel={copy.enterOverview}
          secondaryCtaLabel={copy.startAdvisor}
          onPrimaryAction={handleEnterOverview}
          onSecondaryAction={handleOpenAdvisor}
        />
      </main>

      {/* Bottom subtle hint */}
      <footer className="mx-auto flex w-full max-w-[1408px] flex-col items-center justify-between gap-2 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
        <span>{copy.hint}</span>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <span>{t.footerPrivacyNote}</span>
          <a href="/about" onClick={(e) => { e.preventDefault(); navigate('/about'); }} className="font-medium text-slate-700 hover:underline">
            About
          </a>
          <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }} className="font-medium text-slate-700 hover:underline">
            Privacy
          </a>
        </div>
      </footer>
    </div>
  );
};
