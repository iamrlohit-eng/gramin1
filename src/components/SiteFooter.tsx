import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export const SiteFooter: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="no-print border-t border-slate-200/80 bg-[#fafafa] text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="space-y-1">
          <p className="font-semibold text-[#141414]">{t.footerTagline}</p>
          <p className="text-[11px] text-slate-500">{t.footerPrivacyNote}</p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
          <Link to="/overview" className="hover:text-[#141414] whitespace-nowrap">
            {t.navHome}
          </Link>
          <Link to="/yojanas" className="hover:text-[#141414] whitespace-nowrap">
            {t.navYojanas}
          </Link>
          <Link to="/verify" className="hover:text-[#141414] whitespace-nowrap">
            Verify Seal
          </Link>
          <Link to="/about" className="hover:text-[#141414] whitespace-nowrap">
            About
          </Link>
          <Link to="/contact" className="hover:text-[#141414] whitespace-nowrap">
            Contact
          </Link>
          <Link to="/privacy" className="hover:text-[#141414] whitespace-nowrap">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[#141414] whitespace-nowrap">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
};
