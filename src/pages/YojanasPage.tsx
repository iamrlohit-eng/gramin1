import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  Landmark,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  INDIAN_STATES,
  PRIVATE_LOAN_OFFERS,
  RECENT_GOVT_YOJANAS,
} from '../data/govtYojanas';
import { LiveSchemeUpdate, SchemesFeedResponse } from '../types/dpr';

type CategoryTab = 'all' | 'govt' | 'private';

const SEEN_IDS_STORAGE_KEY = 'graminartha_seen_live_scheme_ids';
const AUTO_POLL_MS = 45_000;

export const YojanasPage: React.FC = () => {
  const { language, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<CategoryTab>('all');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [liveUpdates, setLiveUpdates] = useState<LiveSchemeUpdate[]>([]);
  const [sourcesChecked, setSourcesChecked] = useState<string[]>([]);
  const [lastFetchedAt, setLastFetchedAt] = useState<string>('');
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(true);
  const [feedError, setFeedError] = useState<string>('');

  const [newItemIds, setNewItemIds] = useState<Set<string>>(new Set());
  const [newAlertCount, setNewAlertCount] = useState<number>(0);

  const lastFingerprintRef = useRef<string>('');
  const knownIdsRef = useRef<Set<string> | null>(null);

  const loadKnownIds = (): Set<string> => {
    if (knownIdsRef.current) return knownIdsRef.current;
    try {
      const raw = window.localStorage.getItem(SEEN_IDS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) {
          knownIdsRef.current = new Set(parsed);
          return knownIdsRef.current;
        }
      }
    } catch {
      // Ignore storage error
    }
    knownIdsRef.current = new Set();
    return knownIdsRef.current;
  };

  const persistKnownIds = (ids: Set<string>) => {
    knownIdsRef.current = ids;
    try {
      window.localStorage.setItem(
        SEEN_IDS_STORAGE_KEY,
        JSON.stringify(Array.from(ids).slice(-120)),
      );
    } catch {
      // Ignore storage error
    }
  };

  const fetchLiveSchemes = useCallback(
    async (options?: { isBackgroundPoll?: boolean; stateOverride?: string }) => {
      const stateParam = options?.stateOverride ?? selectedState;
      if (!options?.isBackgroundPoll) {
        setIsLoadingFeed(true);
      }
      setFeedError('');

      try {
        const query = stateParam && stateParam !== 'All' ? `?state=${encodeURIComponent(stateParam)}` : '';
        const res = await fetch(`/api/v1/yojanas/live${query}`, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as SchemesFeedResponse;
        const incoming = Array.isArray(data.liveUpdates) ? data.liveUpdates : [];

        const knownIds = loadKnownIds();
        const hadBaseline = knownIds.size > 0 || Boolean(lastFingerprintRef.current);

        if (hadBaseline) {
          const freshIds = incoming
            .filter((item) => !knownIds.has(item.id))
            .map((item) => item.id);

          if (freshIds.length > 0) {
            setNewItemIds((prev) => {
              const next = new Set(prev);
              freshIds.forEach((id) => next.add(id));
              return next;
            });
            setNewAlertCount(freshIds.length);
          }
        }

        const mergedKnown = new Set(knownIds);
        incoming.forEach((item) => mergedKnown.add(item.id));
        persistKnownIds(mergedKnown);

        lastFingerprintRef.current = data.fingerprint || '';
        setLiveUpdates(incoming);
        setSourcesChecked(Array.isArray(data.sourcesChecked) ? data.sourcesChecked : []);
        setLastFetchedAt(data.fetchedAt || new Date().toISOString());
      } catch {
        if (!options?.isBackgroundPoll) {
          setFeedError('Could not reach live scheme feed right now. Showing verified active schemes below.');
        }
      } finally {
        if (!options?.isBackgroundPoll) {
          setIsLoadingFeed(false);
        }
      }
    },
    [selectedState],
  );

  // Fetch current yojanas & private loans on mount and when state filter changes
  useEffect(() => {
    fetchLiveSchemes({ stateOverride: selectedState });
  }, [fetchLiveSchemes, selectedState]);

  // Auto-check every 45s and refresh automatically when a new yojana occurs
  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchLiveSchemes({ isBackgroundPoll: true, stateOverride: selectedState });
    }, AUTO_POLL_MS);
    return () => window.clearInterval(timer);
  }, [fetchLiveSchemes, selectedState]);

  const filteredLiveUpdates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveUpdates.filter((item) => {
      if (activeTab === 'govt' && item.category !== 'govt_yojana') return false;
      if (activeTab === 'private' && item.category !== 'private_loan') return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveUpdates, activeTab, searchQuery]);

  const filteredGovtYojanas = useMemo(() => {
    if (activeTab === 'private') return [];
    const q = searchQuery.trim().toLowerCase();
    return RECENT_GOVT_YOJANAS.filter((yojana) => {
      if (
        selectedState !== 'All' &&
        yojana.stateFocus &&
        yojana.stateFocus.toLowerCase() !== selectedState.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        yojana.name[language].toLowerCase().includes(q) ||
        yojana.name.en.toLowerCase().includes(q) ||
        yojana.ministry[language].toLowerCase().includes(q) ||
        yojana.subsidyOrBenefit[language].toLowerCase().includes(q) ||
        yojana.eligibilitySummary[language].toLowerCase().includes(q)
      );
    });
  }, [activeTab, selectedState, searchQuery, language]);

  const filteredPrivateLoans = useMemo(() => {
    if (activeTab === 'govt') return [];
    const q = searchQuery.trim().toLowerCase();
    return PRIVATE_LOAN_OFFERS.filter((loan) => {
      if (!q) return true;
      return (
        loan.lenderName.toLowerCase().includes(q) ||
        loan.lenderType.toLowerCase().includes(q) ||
        loan.productName[language].toLowerCase().includes(q) ||
        loan.productName.en.toLowerCase().includes(q) ||
        loan.bestFor[language].toLowerCase().includes(q) ||
        loan.collateralPolicy[language].toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery, language]);

  const formattedUpdatedTime = useMemo(() => {
    if (!lastFetchedAt) return '';
    try {
      return new Date(lastFetchedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }, [lastFetchedAt]);

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 space-y-6">
        {/* Top Sky-to-Meadow Header */}
        <section className="relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
            <svg
              viewBox="0 0 1200 220"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 h-28 w-full"
            >
              <path
                d="M0,130 C260,80 540,160 880,105 C1040,80 1130,98 1200,115 L1200,220 L0,220 Z"
                fill="#88a66e"
                fillOpacity="0.45"
              />
              <path
                d="M0,165 C340,125 720,195 1200,145 L1200,220 L0,220 Z"
                fill="#627e4a"
                fillOpacity="0.55"
              />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col gap-5 rounded-[18px] border border-white/85 bg-white/88 p-5 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-editorial text-2xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl text-balance">
                {t.yojanaHubTitle}
              </h1>
              <p className="mt-1.5 text-sm text-slate-700 sm:text-base">
                {t.yojanaHubSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void fetchLiveSchemes({ stateOverride: selectedState })}
                disabled={isLoadingFeed}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border border-[#627e4a] bg-white px-4 py-2 text-sm font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/10 whitespace-nowrap cursor-pointer disabled:opacity-65"
              >
                {isLoadingFeed ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isLoadingFeed ? t.yojanaRefreshingBtn : t.yojanaRefreshBtn}</span>
              </button>

              <Link
                to="/advisor"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4d6839] whitespace-nowrap"
              >
                <span>{t.yojanaOpenAdvisorBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Automatic Refresh Banner when a New Yojana Occurs */}
        {newAlertCount > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#627e4a]/40 bg-[#627e4a]/12 px-5 py-3.5 text-sm text-[#354a26]"
          >
            <div className="flex items-center gap-2.5 font-semibold">
              <Sparkles className="h-4 w-4 shrink-0 text-[#4d6839]" aria-hidden="true" />
              <span>
                {t.yojanaNewAlertTitle} ({newAlertCount} {t.yojanaNewBadge})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setNewAlertCount(0)}
              aria-label="Dismiss new yojana notice"
              className="rounded-md p-1 text-[#4d6839] hover:bg-white/70 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Filter Bar: Tabs + State + Search */}
        <section className="rounded-[20px] border border-slate-200/80 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Scheme category filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-[12px] border border-slate-200 bg-[#f4f5f5] p-1"
            >
              {(
                [
                  { id: 'all', label: t.yojanaTabAll },
                  { id: 'govt', label: t.yojanaTabGovt },
                  { id: 'private', label: t.yojanaTabPrivate },
                ] as { id: CategoryTab; label: string }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-[9px] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#627e4a] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white hover:text-[#141414]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative min-w-[220px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search yojana, Mudra, HDFC..."
                  className="min-h-[40px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] pl-9 pr-3 text-sm text-[#141414] placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label={t.stateLabel}
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="min-h-[40px] rounded-[9px] border border-slate-200 bg-[#fafafa] px-3 text-sm font-medium text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
              >
                <option value="All">All States (India)</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Live Fetched Current Announcements */}
        <section className="rounded-[24px] border border-slate-200/80 bg-[#fafafa] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1e1e1e] text-white">
                <Sparkles className="h-4 w-4 text-[#a5c18d]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#141414]">
                  {t.yojanaLiveFeedTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.yojanaLiveFeedSub}
                </p>
              </div>
            </div>

            {formattedUpdatedTime && (
              <span className="font-mono-nums text-[11px] font-medium text-slate-500">
                Updated {formattedUpdatedTime}
                {sourcesChecked.length > 0 ? ` · ${sourcesChecked.length} live feeds` : ''}
              </span>
            )}
          </div>

          {feedError && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
              {feedError}
            </p>
          )}

          {isLoadingFeed && liveUpdates.length === 0 ? (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-[16px] border border-slate-200 bg-white py-8 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-[#627e4a]" aria-hidden="true" />
              <span>{t.yojanaRefreshingBtn}</span>
            </div>
          ) : filteredLiveUpdates.length === 0 ? (
            <p className="mt-4 rounded-[16px] border border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">
              No live bulletin items matched this filter. Try switching to All Schemes & Loans or refreshing.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredLiveUpdates.map((item) => {
                const isNew = newItemIds.has(item.id);
                const isGovt = item.category === 'govt_yojana';
                let formattedDate = '';
                try {
                  formattedDate = new Date(item.publishedAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                } catch {
                  formattedDate = '';
                }

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between rounded-[16px] border bg-white p-4 transition-colors ${
                      isNew
                        ? 'border-[#627e4a] ring-1 ring-[#627e4a]/25'
                        : 'border-slate-200 hover:border-[#627e4a]/50'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                              isGovt
                                ? 'border-[#627e4a]/25 bg-[#627e4a]/10 text-[#4d6839]'
                                : 'border-sky-200 bg-sky-50 text-sky-800'
                            }`}
                          >
                            {isGovt ? t.yojanaTabGovt : t.yojanaTabPrivate}
                          </span>
                          {item.isOfficial && (
                            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                              PIB Official
                            </span>
                          )}
                          {isNew && (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                              {t.yojanaNewBadge}
                            </span>
                          )}
                        </div>

                        {formattedDate && (
                          <span className="font-mono-nums text-[11px] text-slate-500">
                            {formattedDate}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-sm font-semibold leading-snug text-[#141414]">
                        {item.title}
                      </h3>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                      <span className="truncate font-medium text-slate-500">{item.source}</span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#4d6839] hover:underline"
                      >
                        <span>Read Notice</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Central & State Govt Yojanas */}
        {filteredGovtYojanas.length > 0 && (
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#627e4a] text-white">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#141414]">
                  {t.recentYojanasTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.recentYojanasSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredGovtYojanas.map((yojana) => (
                <article
                  key={yojana.code}
                  className="flex flex-col justify-between rounded-[16px] border border-slate-200 bg-[#fafafa] p-4 transition-colors hover:border-[#627e4a]/50 hover:bg-white"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-[#627e4a]/25 bg-[#627e4a]/10 px-2 py-0.5 text-[11px] font-bold text-[#4d6839]">
                        {yojana.badge}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {yojana.scope === 'State' ? yojana.stateFocus : 'Govt. of India'}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-sm font-bold text-[#141414]">
                      {yojana.name[language]}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {yojana.ministry[language]}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#627e4a]">
                      {yojana.subsidyOrBenefit[language]}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {yojana.eligibilitySummary[language]}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px]">
                    <div className="text-slate-700 font-mono-nums">
                      <span className="font-sans font-medium text-slate-500">{t.yojanaLimitLabel}: </span>
                      <strong>{yojana.maxLoanLimit}</strong>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-sans font-medium text-slate-500">{t.yojanaInterestLabel}: </span>
                      <strong>{yojana.interestRate}</strong>
                    </div>

                    <a
                      href={yojana.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#4d6839] hover:underline"
                    >
                      <span>{t.yojanaVisitPortal}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Private Banks, Small Finance Banks & NBFC Loans */}
        {filteredPrivateLoans.length > 0 && (
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1e1e1e] text-white">
                <Building2 className="h-4 w-4 text-[#a5c18d]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#141414]">
                  {t.yojanaPrivateSectionTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.yojanaPrivateSectionSub}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredPrivateLoans.map((loan) => (
                <article
                  key={loan.code}
                  className="flex flex-col justify-between rounded-[16px] border border-slate-200 bg-[#fafafa] p-4 transition-colors hover:border-sky-400/60 hover:bg-white"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                        {loan.badge}
                      </span>
                      <span className="font-mono-nums text-[11px] font-semibold text-slate-600">
                        {loan.tenureRange}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-sm font-bold text-[#141414]">
                      {loan.productName[language]}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-sky-800">
                      {loan.collateralPolicy[language]}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {loan.bestFor[language]}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px]">
                    <div className="text-slate-700 font-mono-nums">
                      <span className="font-sans font-medium text-slate-500">{t.yojanaLimitLabel}: </span>
                      <strong>{loan.loanAmountRange}</strong>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-sans font-medium text-slate-500">{t.yojanaInterestLabel}: </span>
                      <strong>{loan.interestRate}</strong>
                    </div>

                    <a
                      href={loan.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#4d6839] hover:underline"
                    >
                      <span>{t.yojanaVisitPortal}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
