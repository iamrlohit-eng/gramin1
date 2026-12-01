import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import {
  CheckCircle2,
  Landmark,
  Loader2,
  Lock,
  Mail,
  Shield,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface LocationState {
  from?: string;
  authRequired?: boolean;
}

export const LoginPage: React.FC = () => {
  const { t } = useLanguage();
  const {
    isAuthenticated,
    signInAsGuest,
    signInWithGoogle,
    signInWithEmail,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cardRef = useRef<HTMLDivElement>(null);

  const state = (location.state as LocationState | null) || null;
  const redirectTarget = state?.from && state.from !== '/login' ? state.from : '/advisor';
  const showAuthNotice = Boolean(state?.authRequired);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Reactive pointer-tracking coordinates for sunlit sky/meadow glass glow
  const rawX = useMotionValue(50);
  const rawY = useMotionValue(50);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24 });

  const reactiveSpotlight = useMotionTemplate`radial-gradient(500px circle at ${smoothX}% ${smoothY}%, rgba(255, 255, 255, 0.55), transparent 65%)`;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    rawX.set(xPct);
    rawY.set(yPct);
  };

  const handlePointerLeave = () => {
    rawX.set(50);
    rawY.set(50);
  };

  const handleGuestAccess = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!termsAgreed) {
      setErrorMsg(t.termsRequiredError);
      return;
    }
    setIsBusy(true);
    try {
      await signInAsGuest(true);
      navigate(redirectTarget, { replace: true });
    } catch {
      setErrorMsg('Unable to start guest session right now.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!termsAgreed) {
      setErrorMsg(t.termsRequiredError);
      return;
    }
    setIsBusy(true);
    const res = await signInWithGoogle(true);
    setIsBusy(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    if (!res.cancelled) {
      navigate(redirectTarget, { replace: true });
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!termsAgreed) {
      setErrorMsg(t.termsRequiredError);
      return;
    }
    setIsBusy(true);
    const res = await signInWithEmail(emailInput.trim(), passwordInput, emailMode, true);
    setIsBusy(false);
    if (res.info) {
      setInfoMsg(res.info);
      setEmailMode('signin');
      return;
    }
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    navigate(redirectTarget, { replace: true });
  };

  return (
    <main className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] p-3 sm:p-4 flex items-center justify-center">
      {/* Outer Sky-to-Meadow Frame matching Landing Page color grading */}
      <div className="relative flex w-full max-w-[1408px] min-h-[calc(100vh-98px)] items-center justify-center overflow-hidden rounded-[28px] lg:rounded-[38px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] px-4 py-10 sm:px-8">
        {/* Atmospheric Sunlight & Meadow SVG Background */}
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

        {/* Centered Frosted Glassmorphic Auth Card with Reactive Motion */}
        <motion.div
          ref={cardRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/90 bg-white/80 px-6 py-10 shadow-[0_30px_80px_-24px_rgba(20,45,60,0.28)] backdrop-blur-xl sm:px-12 sm:py-13"
        >
          {/* Ambient Soft Meadow & Sky Reactive Orbs inside Glass Card */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <motion.div
              animate={{
                scale: [1, 1.07, 1],
                opacity: [0.45, 0.62, 0.45],
              }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-24 -left-20 h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,rgba(136,166,110,0.45)_0%,rgba(98,126,74,0.16)_52%,transparent_75%)] blur-2xl"
            />
            <motion.div
              animate={{
                scale: [1, 1.08, 1],
                opacity: [0.48, 0.64, 0.48],
              }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
              className="absolute -right-16 -top-10 h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(150,193,220,0.65)_0%,rgba(193,222,238,0.3)_50%,transparent_76%)] blur-2xl"
            />
            {/* Pointer-reactive sunlit highlight */}
            <motion.div className="absolute inset-0" style={{ background: reactiveSpotlight }} />
          </div>

          {/* Foreground Content */}
          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Centered Brand Mark */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06 }}
              className="inline-flex items-center gap-2.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0b0b0f] text-white shadow-xs">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-semibold tracking-tight text-[#121212]">
                {t.brandName}
              </span>
            </motion.div>

            {/* Auth-required notice if redirected from protected workspace */}
            {showAuthNotice && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-4 py-1.5 text-xs font-medium text-[#3f552e]"
              >
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.authRequiredNotice}</span>
              </motion.div>
            )}

            {/* Editorial Serif Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="font-editorial mt-6 max-w-lg text-3xl font-normal tracking-[-0.03em] text-[#111] sm:text-5xl text-balance"
            >
              {t.loginTitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18 }}
              className="mt-3 max-w-md text-xs font-medium text-slate-600 sm:text-sm"
            >
              {t.loginSubtitle}
            </motion.p>

            {/* Terms & Conditions and Privacy Policy Explicit Consent */}
            <div className="mt-6 w-full max-w-lg text-left">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 text-xs leading-relaxed text-slate-700 shadow-xs backdrop-blur-md transition-colors hover:border-[#627e4a]/60">
                <input
                  id="login-terms-consent"
                  type="checkbox"
                  checked={termsAgreed}
                  onChange={(e) => {
                    setTermsAgreed(e.target.checked);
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
            </div>

            {/* Primary Frosted Glass Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-5 flex w-full max-w-lg flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <motion.button
                type="button"
                disabled={isBusy}
                onClick={handleGuestAccess}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#1e1e1e] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800 sm:w-auto cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-4 w-4 shrink-0 text-[#a5c18d]" aria-hidden="true" />
                )}
                <span className="truncate">{t.guestButton}</span>
              </motion.button>

              <motion.button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleSignIn}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-slate-200/90 bg-white/90 px-5 py-2.5 text-sm font-semibold text-[#151515] shadow-xs backdrop-blur-md transition-colors hover:bg-white sm:w-auto whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a]"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{t.googleSignInBtn}</span>
              </motion.button>
            </motion.div>

            {/* Hairline OR Divider */}
            <div className="my-7 flex w-full max-w-sm items-center gap-3">
              <div className="h-px flex-1 bg-slate-300/80" />
              <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                OR
              </span>
              <div className="h-px flex-1 bg-slate-300/80" />
            </div>

            {/* Gmail / Email Login Form Only */}
            <div className="w-full max-w-md">
              <p className="mb-3 text-xs font-semibold tracking-wide text-slate-700">
                {t.gmailSectionLabel}
              </p>

              <motion.form
                onSubmit={handleEmailSubmit}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-3"
              >
                <div className="flex items-center rounded-full border border-slate-200/90 bg-white/90 px-4 py-1 shadow-xs backdrop-blur-md focus-within:border-[#627e4a] focus-within:bg-white">
                  <Mail className="h-4 w-4 text-[#627e4a] shrink-0" aria-hidden="true" />
                  <label htmlFor="gmail-input" className="sr-only">
                    {t.gmailSectionLabel}
                  </label>
                  <input
                    id="gmail-input"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={t.gmailPlaceholder}
                    className="min-h-[40px] w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center rounded-full border border-slate-200/90 bg-white/90 p-1.5 pl-4 shadow-xs backdrop-blur-md focus-within:border-[#627e4a] focus-within:bg-white">
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <label htmlFor="gmail-password" className="sr-only">
                    {t.passwordPlaceholder}
                  </label>
                  <input
                    id="gmail-password"
                    type="password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={t.passwordPlaceholder}
                    className="min-h-[40px] w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <motion.button
                    type="submit"
                    disabled={isBusy}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#627e4a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4d6839] whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <span>{emailMode === 'signin' ? t.signInBtn : t.createAccountBtn}</span>
                  </motion.button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEmailMode(emailMode === 'signin' ? 'signup' : 'signin');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="text-xs font-medium text-[#4d6839] hover:underline cursor-pointer"
                >
                  {emailMode === 'signin' ? t.switchToSignup : t.switchToSignin}
                </button>
              </motion.form>

              {infoMsg && (
                <div
                  role="status"
                  className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-[#627e4a]/30 bg-[#627e4a]/10 px-4 py-2.5 text-xs font-medium text-[#3f552e]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-3 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-2.5 text-xs font-medium text-red-800"
                >
                  <p>{errorMsg}</p>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-slate-600">
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#627e4a]" aria-hidden="true" />
              <span>{t.footerPrivacyNote}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
};
