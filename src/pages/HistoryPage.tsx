import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  History,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { TermsConsentGate } from '../components/TermsConsentGate';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ReportHistoryItem, ReportHistoryResponse } from '../types/dpr';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function formatRs(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 'Rs. 0';
  return `Rs. ${Math.round(num).toLocaleString('en-IN')}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const HistoryPage: React.FC = () => {
  const { t } = useLanguage();
  const { token, hasAcceptedTerms, fetchReportHistory } = useAuth();

  const [data, setData] = useState<ReportHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingAuditId, setDownloadingAuditId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const res = await fetchReportHistory();
    setData(res);
    setLoading(false);
  }, [fetchReportHistory]);

  useEffect(() => {
    if (hasAcceptedTerms) {
      void loadHistory();
    } else {
      setLoading(false);
    }
  }, [hasAcceptedTerms, loadHistory]);

  const handleDownloadPdf = async (item: ReportHistoryItem) => {
    if (!hasAcceptedTerms) return;
    setDownloadError('');
    setDownloadingAuditId(item.audit_id);
    try {
      const pdfUrl = `${API_BASE}${item.pdf_url.startsWith('/') ? item.pdf_url : `/${item.pdf_url}`}`;
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(pdfUrl, {
        headers,
        credentials: 'include',
      });
      if (!res.ok) {
        setDownloadError('Please accept Terms & Conditions or sign in again to download PDF.');
        return;
      }
      const blob = await res.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `DPR_${item.audit_id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 10000);
      await loadHistory();
    } catch {
      setDownloadError('Unable to download PDF file right now.');
    } finally {
      setDownloadingAuditId(null);
    }
  };

  if (!hasAcceptedTerms) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <TermsConsentGate onAccepted={() => void loadHistory()} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#4d6839] uppercase">
            <History className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
            <span>{t.navHistory}</span>
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-normal tracking-[-0.02em] text-[#141414] sm:text-4xl">
            {t.historyTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.historySubtitle}</p>
        </div>

        <Link
          to="/advisor"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4d6839] whitespace-nowrap shrink-0"
        >
          <PlusCircle className="h-4 w-4 text-[#a5c18d]" aria-hidden="true" />
          <span>{t.createAnotherBtn}</span>
        </Link>
      </div>

      {downloadError && (
        <div
          role="alert"
          className="mt-5 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
        >
          {downloadError}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-medium text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading PDF &amp; report history...</span>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {/* 4 Summary KPIs */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[18px] border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">{t.historyTotalLabel}</p>
              <p className="font-mono-nums mt-2 text-3xl font-bold text-[#141414]">
                {data?.myTotalGenerated ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-slate-200/80 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">{t.historyDownloadsLabel}</p>
              <p className="font-mono-nums mt-2 text-3xl font-bold text-[#4d6839]">
                {data?.myTotalDownloads ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-slate-200/80 bg-[#fafafa] p-5">
              <p className="text-xs font-semibold text-slate-500">{t.historyBeforeLabel}</p>
              {data?.previousReport ? (
                <>
                  <p className="mt-2 truncate text-sm font-bold text-[#141414]">
                    #{data.previousReport.sequence_number} · {data.previousReport.business_type}
                  </p>
                  <p className="font-mono mt-0.5 text-xs text-slate-500">
                    {data.previousReport.audit_id}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm font-medium text-slate-400">—</p>
              )}
            </div>

            <div className="rounded-[18px] border border-[#627e4a]/30 bg-[#627e4a]/8 p-5">
              <p className="text-xs font-semibold text-[#4d6839]">{t.historyAfterLabel}</p>
              {data?.latestReport ? (
                <>
                  <p className="mt-2 truncate text-sm font-bold text-[#141414]">
                    #{data.latestReport.sequence_number} · {data.latestReport.business_type}
                  </p>
                  <p className="font-mono mt-0.5 text-xs text-[#4d6839]">
                    {data.latestReport.audit_id}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm font-medium text-slate-400">—</p>
              )}
            </div>
          </section>

          {/* Before vs After Comparison Card */}
          {data?.previousReport && data?.latestReport && (
            <section className="rounded-[24px] border border-[#627e4a]/30 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#141414]">
                {t.historyBeforeAfterTitle}
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { label: t.historyBeforeLabel, item: data.previousReport, highlight: false },
                  { label: t.historyAfterLabel, item: data.latestReport, highlight: true },
                ].map(({ label, item, highlight }) => (
                  <div
                    key={item.audit_id}
                    className={`rounded-[18px] border p-5 ${
                      highlight
                        ? 'border-[#627e4a]/40 bg-[#627e4a]/6'
                        : 'border-slate-200 bg-[#fafafa]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          highlight
                            ? 'bg-[#627e4a] text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {label} (#{item.sequence_number})
                      </span>
                      <span className="font-mono text-xs text-slate-500">{item.audit_id}</span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#141414]">
                      {item.business_type}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {item.district} · {item.scheme_name}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-3 text-xs">
                      <div>
                        <span className="text-slate-500">Outlay</span>
                        <p className="font-mono-nums font-bold text-[#141414]">
                          {formatRs(item.total_cost)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Subsidy</span>
                        <p className="font-mono-nums font-bold text-[#4d6839]">
                          {formatRs(item.subsidy_amount)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">DSCR</span>
                        <p className="font-mono-nums font-bold text-[#141414]">
                          {item.dscr ? `${item.dscr}x` : 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={`/report/${encodeURIComponent(item.audit_id)}`}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
                        <span>{t.historyOpenReportBtn}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDownloadPdf(item)}
                        disabled={downloadingAuditId === item.audit_id}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#1e1e1e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.historyDownloadPdfBtn}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Sequential Report Timeline */}
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#141414]">
                {t.historyTimelineTitle}
              </h2>
              <span className="font-mono-nums text-xs font-semibold text-slate-500">
                {data?.myHistory.length ?? 0} reports
              </span>
            </div>

            {!data || data.myHistory.length === 0 ? (
              <div className="mt-6 rounded-[18px] border border-dashed border-slate-300 bg-[#fafafa] p-8 text-center">
                <p className="font-display text-base font-bold text-[#141414]">
                  {t.historyEmptyTitle}
                </p>
                <p className="mt-1.5 text-sm text-slate-600">{t.historyEmptyDesc}</p>
                <Link
                  to="/advisor"
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-[9px] bg-[#627e4a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4d6839]"
                >
                  <span>{t.goToAdvisorBtn}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {data.myHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 rounded-[16px] border border-slate-200/80 bg-[#fafafa] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-nums rounded-md bg-[#1e1e1e] px-2 py-0.5 font-bold text-white">
                          #{item.sequence_number}
                        </span>
                        <span className="font-mono font-semibold text-[#4d6839]">
                          {item.audit_id}
                        </span>
                        {item.previous_audit_id && (
                          <span className="text-[11px] text-slate-500">
                            after <span className="font-mono">{item.previous_audit_id}</span>
                          </span>
                        )}
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{formatDateTime(item.created_at)}</span>
                      </div>

                      <h3 className="mt-1.5 font-display text-base font-bold text-[#141414]">
                        {item.business_type}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {item.district} · {item.scheme_name} · Outlay{' '}
                        <strong className="font-mono-nums text-[#141414]">
                          {formatRs(item.total_cost)}
                        </strong>{' '}
                        · Subsidy{' '}
                        <strong className="font-mono-nums text-[#4d6839]">
                          {formatRs(item.subsidy_amount)}
                        </strong>{' '}
                        · PDF downloads:{' '}
                        <strong className="font-mono-nums text-[#141414]">
                          {item.pdf_download_count}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to={`/report/${encodeURIComponent(item.audit_id)}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
                        <span>{t.historyOpenReportBtn}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDownloadPdf(item)}
                        disabled={downloadingAuditId === item.audit_id}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#1e1e1e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
                      >
                        {downloadingAuditId === item.audit_id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{t.historyDownloadPdfBtn}</span>
                      </button>
                      <Link
                        to={`/verify/${encodeURIComponent(item.audit_id)}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#627e4a]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#4d6839] hover:bg-[#627e4a]/10"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.auditSealVerifyBtn}</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Every User Generation Tracker */}
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#141414]">
                  {t.historyAllUsersTitle}
                </h2>
              </div>
              <span className="font-mono-nums text-xs font-semibold text-slate-500">
                {data?.totalTrackedUsers ?? 0} users · {data?.totalPlatformReports ?? 0} PDFs
              </span>
            </div>

            {!data || data.allUsersTracker.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No user PDF records tracked yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 px-3">Method &amp; Terms</th>
                      <th className="py-2.5 px-3 text-right">PDFs Generated</th>
                      <th className="py-2.5 px-3 text-right">PDF Downloads</th>
                      <th className="py-2.5 pl-3">Recent PDF Sequence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.allUsersTracker.map((userRow) => (
                      <tr key={userRow.user_id} className="align-top hover:bg-[#fafafa]">
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-[#141414]">{userRow.user_identifier}</p>
                          <p className="text-[11px] text-slate-500">
                            Latest: {formatDateTime(userRow.latest_generated_at)}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {userRow.auth_method.replace('_', ' ')}
                            </span>
                            {userRow.terms_accepted && (
                              <span className="inline-flex items-center gap-1 rounded bg-[#627e4a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#4d6839]">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                {t.termsAcceptedBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="font-mono-nums py-3 px-3 text-right font-bold text-[#141414]">
                          {userRow.total_generated}
                        </td>
                        <td className="font-mono-nums py-3 px-3 text-right font-semibold text-[#4d6839]">
                          {userRow.total_pdf_downloads}
                        </td>
                        <td className="py-3 pl-3">
                          <div className="flex flex-wrap gap-1.5">
                            {userRow.recent_reports.slice(0, 4).map((rep) => (
                              <span
                                key={rep.audit_id}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                <strong className="font-mono-nums text-[#4d6839]">
                                  #{rep.sequence_number}
                                </strong>
                                <span className="truncate max-w-[140px]">{rep.business_type}</span>
                                <span className="font-mono text-slate-400">
                                  ({rep.audit_id.slice(-8)})
                                </span>
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
};
