import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { History, LogOut, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode, LoginRecordItem } from '../types/dpr';

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिंदी' },
];

export const Navbar: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { isAuthenticated, session, signOut, fetchLoginHistory } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [records, setRecords] = useState<LoginRecordItem[]>([]);

  const isActive = (path: string) => {
    if (path === '/overview') return location.pathname === '/overview';
    return location.pathname.startsWith(path);
  };

  const handleSignOut = async () => {
    setHistoryOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleToggleHistory = async () => {
    const next = !historyOpen;
    setHistoryOpen(next);
    if (next) {
      setHistoryLoading(true);
      const list = await fetchLoginHistory();
      setRecords(list);
      setHistoryLoading(false);
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-[#fdfdfd]/95 text-slate-900 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/overview"
          className="font-display text-lg font-bold tracking-tight text-[#141414] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#627e4a]"
        >
          {t.brandName}
        </Link>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <Link
            to="/overview"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
              isActive('/overview')
                ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            {t.navHome}
          </Link>

          <Link
            to="/yojanas"
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
              isActive('/yojanas')
                ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            {t.navYojanas}
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/advisor"
                className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                  isActive('/advisor')
                    ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {t.navAdvisor}
              </Link>
              <Link
                to="/report/sample"
                className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                  isActive('/report')
                    ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {t.navSampleReport}
              </Link>
              <Link
                to="/history"
                className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                  isActive('/history')
                    ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {t.navHistory}
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                isActive('/login')
                  ? 'text-[#4d6839] font-semibold underline decoration-[#627e4a] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              {t.navLogin}
            </Link>
          )}
        </nav>

        {/* Zone 3: Persistent Language Toggle + Account / Auth Action */}
        <div className="relative flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center rounded-lg border border-slate-200 bg-[#f4f5f5] p-0.5"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  aria-pressed={active}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                    active
                      ? 'bg-[#627e4a] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={handleToggleHistory}
                title="Recent Sign-In Records"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1.5 text-xs font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <History className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
                <span className="max-w-[90px] sm:max-w-[140px] truncate">{session?.identifier}</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.signOutBtn}</span>
              </button>

              {historyOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">Sign-In Records</span>
                    <button
                      type="button"
                      onClick={() => setHistoryOpen(false)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {historyLoading ? (
                    <p className="py-4 text-center text-xs text-slate-500">Loading records...</p>
                  ) : records.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">No recent records.</p>
                  ) : (
                    <ul className="mt-2 max-h-60 divide-y divide-slate-100 overflow-y-auto">
                      {records.map((rec) => (
                        <li key={rec.id} className="py-2 text-xs">
                          <div className="flex items-center justify-between font-medium text-slate-800">
                            <span>{rec.auth_method.replace('_', ' ')}</span>
                            <span className="font-mono-nums text-[11px] text-slate-500">
                              {new Date(rec.logged_in_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {rec.identifier}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 border-t border-slate-100 pt-2.5">
                    <Link
                      to="/history"
                      onClick={() => setHistoryOpen(false)}
                      className="inline-flex w-full items-center justify-center rounded-lg bg-[#627e4a]/10 px-3 py-2 text-xs font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/20"
                    >
                      {t.historyViewAllBtn} →
                    </Link>
                  </div>
                </div>
              )}
            </>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#1e1e1e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {t.navLogin}
            </Link>
          )}
        </div>
      </div>

      {/* Compact Mobile Navigation Row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-medium text-slate-600"
      >
        <Link
          to="/overview"
          className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
            isActive('/overview') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
          }`}
        >
          {t.navHome}
        </Link>
        <Link
          to="/yojanas"
          className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
            isActive('/yojanas') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
          }`}
        >
          {t.navYojanas}
        </Link>
        {isAuthenticated ? (
          <>
            <Link
              to="/advisor"
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
                isActive('/advisor') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
              }`}
            >
              {t.navAdvisor}
            </Link>
            <Link
              to="/report/sample"
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
                isActive('/report') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
              }`}
            >
              {t.navSampleReport}
            </Link>
            <Link
              to="/history"
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
                isActive('/history') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
              }`}
            >
              {t.navHistory}
            </Link>
          </>
        ) : (
          <Link
            to="/login"
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 ${
              isActive('/login') ? 'bg-[#627e4a]/12 font-semibold text-[#4d6839]' : ''
            }`}
          >
            {t.navLogin}
          </Link>
        )}
      </nav>
    </header>
  );
};
