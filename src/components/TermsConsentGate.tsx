import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCheck2, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface TermsConsentGateProps {
  onAccepted?: () => void;
}

export const TermsConsentGate: React.FC<TermsConsentGateProps> = ({ onAccepted }) => {
  const { t } = useLanguage();
  const { acceptTerms } = useAuth();
  const [checked, setChecked] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!checked) {
      setErrorMsg(t.termsRequiredError);
      return;
    }
    setIsBusy(true);
    const res = await acceptTerms();
    setIsBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || t.termsRequiredError);
      return;
    }
    onAccepted?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 px-4 py-6 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl rounded-[24px] border border-slate-200 bg-[#fdfdfd] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#627e4a]/15 text-[#4d6839]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="terms-gate-title"
              className="font-editorial text-2xl font-normal tracking-[-0.02em] text-[#141414]"
            >
              {t.termsGateTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.termsGateSubtitle}</p>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5 rounded-[16px] border border-slate-200/80 bg-[#fafafa] p-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
            <span>{t.termsGateBullet1}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
            <span>{t.termsGateBullet2}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
            <span>{t.termsGateBullet3}</span>
          </li>
        </ul>

        <form onSubmit={handleConfirm} className="mt-5 space-y-4">
          <label className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700 transition-colors hover:border-[#627e4a]/60 sm:text-sm">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => {
                setChecked(e.target.checked);
                if (errorMsg) setErrorMsg('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#627e4a] cursor-pointer"
            />
            <span>
              {t.termsConsentLabelPrefix}
              <Link
                to="/terms"
                className="font-semibold text-[#4d6839] underline hover:text-[#141414]"
              >
                {t.termsLinkText}
              </Link>{' '}
              &amp;{' '}
              <Link
                to="/privacy"
                className="font-semibold text-[#4d6839] underline hover:text-[#141414]"
              >
                {t.privacyLinkText}
              </Link>
              {t.termsConsentLabelSuffix}
            </span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[12px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link
              to="/overview"
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline"
            >
              ← {t.navHome}
            </Link>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#627e4a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{t.termsGateAgreeBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
