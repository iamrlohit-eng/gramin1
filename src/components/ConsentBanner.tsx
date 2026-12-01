import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const CONSENT_STORAGE_KEY = 'graminartha_consent_v1';

export const ConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage availability error
    }
  }, []);

  const handleAcknowledge = () => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
    } catch {
      // Ignore storage error
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Privacy and cookie notice"
      className="no-print fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-[18px] border border-slate-200 bg-white/95 p-4 shadow-[0_18px_45px_-16px_rgba(15,23,42,0.22)] backdrop-blur-md sm:flex sm:items-center sm:justify-between sm:gap-4"
    >
      <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
        <p>
          We use essential session cookies for sign-in security and device storage for language
          preferences. Applicant names &amp; phone numbers never leave your browser.{' '}
          <Link to="/privacy" className="font-semibold text-[#4d6839] underline">
            Privacy Policy
          </Link>
        </p>
      </div>

      <button
        type="button"
        onClick={handleAcknowledge}
        className="mt-3 inline-flex min-h-[38px] w-full shrink-0 items-center justify-center rounded-[9px] bg-[#1e1e1e] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4d6839] sm:mt-0 sm:w-auto cursor-pointer"
      >
        Got It
      </button>
    </aside>
  );
};
