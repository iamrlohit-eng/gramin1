import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  History,
  IndianRupee,
  Landmark,
  LayoutGrid,
  Loader2,
  MapPin,
  MessageCircle,
  PlusCircle,
  Printer,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BankDprSheet } from '../components/BankDprSheet';
import { TermsConsentGate } from '../components/TermsConsentGate';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SAMPLE_DEMO_REPORT } from '../data/mockDpr';
import {
  CostBreakdownItem,
  DPRGenerateResponse,
  DprReport,
  LocalApplicantPii,
  MonthlyCashFlowPoint,
} from '../types/dpr';
import { calculateReportDscr, requestReportAuditSeal } from '../utils/auditSealClient';
import { downloadBankDprPdf } from '../utils/dprPdfExport';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function parseDec(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function formatRs(value: string | number | null | undefined, showDecimals = false): string {
  const num = parseDec(value);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const hasCents = Math.abs(abs - Math.round(abs)) > 0.005;
  return `${sign}Rs. ${abs.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals || hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatINR(value: number): string {
  return formatRs(value);
}

function mapBackendResponseToSheetReport(data: DPRGenerateResponse): DprReport {
  const cost = data.financial_analysis.cashflow.cost;
  const rows = data.financial_analysis.cashflow.rows || [];
  const totalCost = parseDec(cost.total_cost);
  const capex = parseDec(cost.capex) + parseDec(cost.preoperative);
  const workingCapital = parseDec(cost.working_capital);
  const subsidyAmt = parseDec(cost.subsidy_amount);
  const bankLoan = parseDec(cost.bank_loan);
  const ownContribution = parseDec(cost.promoter_margin);
  const avgMonthlyRev =
    rows.length > 0
      ? rows.reduce((sum, r) => sum + parseDec(r.revenue), 0) / rows.length
      : 0;
  const avgMonthlyOpex =
    rows.length > 0
      ? rows.reduce((sum, r) => sum + parseDec(r.opex), 0) / rows.length
      : 0;
  const emi = parseDec(data.financial_analysis.emi);
  const dscrVal = parseDec(data.financial_analysis.dscr.dscr);

  const capexBreakdown: CostBreakdownItem[] = (data.extracted_profile.capex_items || []).map(
    (item) => ({
      item: item.asset_name,
      type: 'CapEx',
      amount: parseDec(item.cost),
    })
  );
  if (parseDec(cost.preoperative) > 0) {
    capexBreakdown.push({
      item: 'Pre-operative & Registration Setup',
      type: 'CapEx',
      amount: parseDec(cost.preoperative),
    });
  }
  if (workingCapital > 0) {
    capexBreakdown.push({
      item: 'Initial Working Capital Margin',
      type: 'Working Capital',
      amount: workingCapital,
    });
  }

  const cashFlowPoints: MonthlyCashFlowPoint[] = rows.map((r) => ({
    month: `M${r.month}`,
    monthIndex: r.month,
    revenue: parseDec(r.revenue),
    expenses: parseDec(r.opex) + parseDec(r.debt_service),
    netCashFlow: parseDec(r.net_cash),
    cumulativeProfit: parseDec(r.closing_cash),
  }));

  const district =
    data.extracted_profile.district || data.audit_seal.district || 'Davangere';
  const businessTitle =
    data.extracted_profile.business_type ||
    data.audit_seal.business_type ||
    'Rural Micro-Enterprise';
  const lang = data.extracted_profile.language || 'en';
  const insight =
    data.extracted_profile.local_market_insight ||
    `Local district benchmarks in ${district} support steady demand for ${businessTitle}.`;

  return {
    id: data.audit_seal.audit_id,
    createdAt: data.audit_seal.timestamp_utc || new Date().toISOString(),
    businessTitle,
    sector: data.extracted_profile.sector || 'Micro-Enterprise',
    district,
    category: data.extracted_profile.category || 'Women',
    language: lang,
    userQuery: businessTitle,
    capex,
    workingCapital,
    totalProjectCost: totalCost,
    ownContribution,
    businessStage: data.extracted_profile.business_stage || 'new',
    areaType: data.extracted_profile.area_type || 'rural',
    expectedMonthlyRevenue: Math.round(avgMonthlyRev),
    expectedMonthlyExpenses: Math.round(avgMonthlyOpex),
    expectedMonthlyProfit: Math.max(0, Math.round(avgMonthlyRev - avgMonthlyOpex - emi)),
    safeMonthlyEmi: emi,
    dscr: dscrVal,
    breakEvenMonths: data.financial_analysis.breakeven.payback_month || 5,
    schemeMatch: {
      schemeName: data.scheme_match.scheme_name,
      schemeCode: 'PMEGP',
      subsidyPercentage: parseDec(data.scheme_match.subsidy_pct),
      subsidyAmount: subsidyAmt,
      netLoanRequired: bankLoan,
      interestRateAnnual: parseDec(data.scheme_match.interest_rate_pct),
      tenureMonths: data.scheme_match.tenure_months,
      eligibilityNote: data.scheme_match.rationale,
    },
    auditSeal: {
      audit_id: data.audit_seal.audit_id,
      sha256_fingerprint: data.audit_seal.sha256_fingerprint,
      timestamp: data.audit_seal.timestamp_utc || data.audit_seal.timestamp || '',
      district,
      business_type: businessTitle,
      total_budget: totalCost,
      subsidy_amount: subsidyAmt,
      net_loan_required: bankLoan,
      dscr: dscrVal,
      matched_scheme: data.scheme_match.scheme_name,
      audit_status: data.audit_seal.audit_status,
      verify_url: data.audit_seal.verify_url,
      qr_image_data_uri: data.audit_seal.qr_image_data_uri,
    },
    costBreakdown: capexBreakdown,
    monthlyCashFlow: cashFlowPoints,
    advisorySummary: {
      en: data.advisory_summary,
      kn: data.advisory_summary,
      hi: data.advisory_summary,
    },
    localMarketInsight: {
      en: insight,
      kn: insight,
      hi: insight,
    },
  };
}

export const ReportPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { language, t } = useLanguage();
  const { token, isAuthenticated, hasAcceptedTerms, fetchReportHistory } = useAuth();

  const [backendReport, setBackendReport] = useState<DPRGenerateResponse | null>(null);
  const [sampleReport, setSampleReport] = useState<DprReport | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [historyBanner, setHistoryBanner] = useState<{
    sequenceNumber: number;
    totalGenerated: number;
    previousAuditId: string | null;
  } | null>(null);
  const [localPii, setLocalPii] = useState<LocalApplicantPii>({
    name: '',
    phone: '',
  });
  const [isDownloadingSample, setIsDownloadingSample] = useState(false);
  const [isDownloadingBackendPdf, setIsDownloadingBackendPdf] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<{ filename: string; url: string } | null>(
    null
  );
  const [downloadError, setDownloadError] = useState('');
  const [viewMode, setViewMode] = useState<'dashboard' | 'bank_a4'>('dashboard');

  useEffect(() => {
    return () => {
      if (downloadNotice?.url) {
        window.URL.revokeObjectURL(downloadNotice.url);
      }
    };
  }, [downloadNotice]);

  useEffect(() => {
    const navState = (location.state as {
      generatedReport?: DPRGenerateResponse;
      localPii?: LocalApplicantPii;
    } | null) || null;

    // 1. Read applicant PII from navigation state or local sessionStorage (never persisted on server)
    if (navState?.localPii) {
      setLocalPii(navState.localPii);
    } else {
      try {
        const piiRaw = window.sessionStorage.getItem('graminartha_local_pii');
        if (piiRaw) {
          setLocalPii(JSON.parse(piiRaw) as LocalApplicantPii);
        }
      } catch {
        // Ignore malformed storage
      }
    }

    // 2. Keep /report/sample working as a static walkthrough preview
    if (id === 'sample') {
      setBackendReport(null);
      setSampleReport(SAMPLE_DEMO_REPORT);
      setHistoryBanner(null);
      return;
    }

    // 3. Prefer freshly generated report passed via React Router state (works even when sessionStorage is blocked)
    if (
      navState?.generatedReport?.financial_analysis &&
      navState?.generatedReport?.audit_seal &&
      navState?.generatedReport?.scheme_match &&
      (!id || navState.generatedReport.audit_seal.audit_id === id)
    ) {
      setBackendReport(navState.generatedReport);
      setSampleReport(null);
      setIsLoadingReport(false);
      return;
    }

    // 4. Read dynamic DPRGenerateResponse from sessionStorage only when it matches the requested audit ID
    try {
      const rawReport = window.sessionStorage.getItem('graminartha_report_data');
      if (rawReport) {
        const parsed = JSON.parse(rawReport) as DPRGenerateResponse;
        if (
          parsed?.financial_analysis &&
          parsed?.audit_seal &&
          parsed?.scheme_match &&
          (!id || parsed.audit_seal.audit_id === id)
        ) {
          setBackendReport(parsed);
          setSampleReport(null);
          return;
        }
      }
    } catch {
      // Ignore malformed report JSON and fetch from history below
    }

    if (!id) {
      navigate('/advisor', { replace: true });
      return;
    }

    if (!hasAcceptedTerms) {
      return;
    }

    let active = true;
    setIsLoadingReport(true);
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    void fetch(`${API_BASE}/api/v1/reports/${encodeURIComponent(id)}`, {
      headers,
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Report not found');
        return (await res.json()) as {
          record?: { sequence_number?: number; previous_audit_id?: string | null };
          report?: DPRGenerateResponse;
        };
      })
      .then((payload) => {
        if (!active) return;
        if (payload?.report?.financial_analysis && payload?.report?.audit_seal) {
          const loaded = payload.report;
          if (payload.record?.sequence_number && !loaded.history_meta) {
            loaded.history_meta = {
              sequence_number: payload.record.sequence_number,
              previous_audit_id: payload.record.previous_audit_id ?? null,
              created_at: loaded.audit_seal.timestamp_utc || new Date().toISOString(),
            };
          }
          setBackendReport(loaded);
          setSampleReport(null);
          setIsLoadingReport(false);
        } else {
          navigate('/advisor', { replace: true });
        }
      })
      .catch(() => {
        if (!active) return;
        setIsLoadingReport(false);
        navigate('/advisor', { replace: true });
      });

    return () => {
      active = false;
    };
  }, [id, hasAcceptedTerms, token, navigate, location.state]);

  useEffect(() => {
    if (!isAuthenticated || !hasAcceptedTerms || !backendReport) {
      return;
    }
    let active = true;
    void fetchReportHistory().then((res) => {
      if (!active || !res) return;
      const currentAuditId = backendReport.audit_seal.audit_id;
      const matched = res.myHistory.find((h) => h.audit_id === currentAuditId);
      const seq = matched?.sequence_number || backendReport.history_meta?.sequence_number || res.myTotalGenerated;
      const prevId =
        matched?.previous_audit_id ??
        backendReport.history_meta?.previous_audit_id ??
        res.previousReport?.audit_id ??
        null;
      setHistoryBanner({
        sequenceNumber: seq || 1,
        totalGenerated: res.myTotalGenerated || 1,
        previousAuditId: prevId && prevId !== currentAuditId ? prevId : null,
      });
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, hasAcceptedTerms, backendReport, fetchReportHistory]);

  // Ensure /report/sample still obtains a live audit seal if unsealed
  useEffect(() => {
    if (!sampleReport || sampleReport.auditSeal) return;
    const controller = new AbortController();
    requestReportAuditSeal(sampleReport, controller.signal).then((seal) => {
      if (!seal || controller.signal.aborted) return;
      setSampleReport((prev) => (prev ? { ...prev, auditSeal: seal } : prev));
    });
    return () => {
      controller.abort();
    };
  }, [sampleReport]);

  const sheetReport = useMemo(() => {
    if (backendReport) return mapBackendResponseToSheetReport(backendReport);
    return sampleReport;
  }, [backendReport, sampleReport]);

  const applicantName = (localPii.name ?? localPii.applicantName ?? '').trim();
  const applicantPhone = (localPii.phone ?? localPii.applicantPhone ?? '').trim();
  const displayName = applicantName || t.guestApplicantFallback;

  const cashflowChartData = useMemo(() => {
    if (!backendReport) return [];
    return (backendReport.financial_analysis.cashflow.rows || []).map((row) => ({
      month: `M${row.month}`,
      revenue: parseDec(row.revenue),
      opex: parseDec(row.opex),
      net_cash: parseDec(row.net_cash),
      closing_cash: parseDec(row.closing_cash),
    }));
  }, [backendReport]);

  const formattedSampleDate = useMemo(() => {
    if (!sampleReport) return '';
    try {
      return new Date(sampleReport.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Today';
    }
  }, [sampleReport]);

  const handleDownloadGeneratedPdf = async (pdfHref: string, auditId: string) => {
    if (isAuthenticated && !hasAcceptedTerms) {
      setDownloadError(t.termsRequiredError);
      return;
    }
    setIsDownloadingBackendPdf(true);
    setDownloadError('');
    try {
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(pdfHref, {
        headers,
        credentials: 'include',
      });
      if (!res.ok) {
        if (res.status === 404 && sheetReport) {
          const { filename, blobUrl } = downloadBankDprPdf(
            sheetReport,
            localPii,
            sheetReport.district
          );
          setDownloadNotice({ filename, url: blobUrl });
          return;
        }
        let errText = 'Please agree to Terms & Conditions before downloading the PDF.';
        try {
          const errData = (await res.json()) as { detail?: string; error?: string };
          if (errData.detail || errData.error) {
            errText = errData.detail || errData.error || errText;
          }
        } catch {
          // Ignore non-JSON response
        }
        setDownloadError(errText);
        return;
      }
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const filename = `DPR_${auditId}.pdf`;
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setDownloadNotice({ filename, url: blobUrl });
    } catch {
      if (sheetReport) {
        try {
          const { filename, blobUrl } = downloadBankDprPdf(
            sheetReport,
            localPii,
            sheetReport.district
          );
          setDownloadNotice({ filename, url: blobUrl });
          return;
        } catch {
          // Fall through to error message
        }
      }
      setDownloadError('Could not download the compiled PDF right now. Please try again.');
    } finally {
      setIsDownloadingBackendPdf(false);
    }
  };

  const handleDownloadSamplePdf = async () => {
    if (!sampleReport) return;
    if (isAuthenticated && !hasAcceptedTerms) {
      setDownloadError(t.termsRequiredError);
      return;
    }
    setIsDownloadingSample(true);
    setDownloadError('');
    try {
      let reportToExport = sampleReport;
      if (!reportToExport.auditSeal) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 1500);
        const seal = await requestReportAuditSeal(reportToExport, controller.signal);
        window.clearTimeout(timeoutId);
        if (seal) {
          reportToExport = { ...reportToExport, auditSeal: seal };
          setSampleReport(reportToExport);
        }
      }
      const { filename, blobUrl } = downloadBankDprPdf(
        reportToExport,
        localPii,
        sampleReport.district
      );
      setDownloadNotice({ filename, url: blobUrl });

      if (isAuthenticated && hasAcceptedTerms) {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        void fetch(
          `${API_BASE}/api/v1/reports/${encodeURIComponent(
            reportToExport.auditSeal?.audit_id || 'SAMPLE'
          )}/downloaded`,
          {
            method: 'POST',
            headers,
            credentials: 'include',
          }
        ).catch(() => undefined);
      }
    } catch {
      setDownloadError(
        'Could not save PDF directly in this browser. Use the Print A4 button next to it.'
      );
    } finally {
      setIsDownloadingSample(false);
    }
  };

  if (isLoadingReport) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4 py-12 text-sm font-medium text-slate-600">
        {isAuthenticated && !hasAcceptedTerms && <TermsConsentGate />}
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#627e4a]" aria-hidden="true" />
        <span>Loading Bankable DPR Report...</span>
      </main>
    );
  }

  // Render dynamic DPRGenerateResponse view
  if (backendReport && sheetReport) {
    const {
      extracted_profile: profile,
      scheme_match: scheme,
      financial_analysis: fin,
      advisory_summary: advisory,
      audit_council: council,
      audit_seal: seal,
      pdf_url: pdfUrl,
    } = backendReport;

    const cost = fin.cashflow.cost;
    const businessType = profile.business_type || seal.business_type;
    const district = profile.district || seal.district;
    const pdfHref = `${API_BASE}${pdfUrl.startsWith('/') ? pdfUrl : `/${pdfUrl}`}`;

    const whatsappMessage = encodeURIComponent(
      `${t.brandName} - Verified Bankable DPR\n` +
        `Unit: ${businessType} (${district})\n` +
        `${t.applicantDetailsLabel}: ${displayName}${applicantPhone ? ` (${applicantPhone})` : ''}\n` +
        `Total Project Outlay: ${formatRs(cost.total_cost)}\n` +
        `Matched Subsidy (${scheme.scheme_name}): ${formatRs(cost.subsidy_amount)} (${scheme.subsidy_pct}%)\n` +
        `Net Bank Loan: ${formatRs(cost.bank_loan)} | Monthly EMI: ${formatRs(fin.emi, true)}\n` +
        `DSCR: ${fin.dscr.dscr ?? 'N/A'}x | Payback: Month ${fin.breakeven.payback_month ?? 'N/A'}\n` +
        `Verify Live Seal (${seal.audit_id}): ${seal.verify_url}`
    );

    const formattedIssuedAt = (() => {
      try {
        if (seal.timestamp_utc) {
          return new Date(seal.timestamp_utc).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });
        }
      } catch {
        // Fallback below
      }
      return seal.timestamp_utc || seal.timestamp || 'Today';
    })();

    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {isAuthenticated && !hasAcceptedTerms && <TermsConsentGate />}

        {historyBanner && (
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#627e4a]/30 bg-[#627e4a]/8 px-4 py-2.5 text-xs font-medium text-[#2b3c20]">
            <div className="flex flex-wrap items-center gap-2">
              <History className="h-4 w-4 shrink-0 text-[#4d6839]" aria-hidden="true" />
              <span>
                Report{' '}
                <strong className="font-mono-nums">
                  #{historyBanner.sequenceNumber} of {historyBanner.totalGenerated}
                </strong>
                {historyBanner.previousAuditId ? (
                  <>
                    {' · '}
                    <Link
                      to={`/report/${encodeURIComponent(historyBanner.previousAuditId)}`}
                      className="font-semibold text-[#4d6839] underline hover:text-[#141414]"
                    >
                      {t.historyBeforeLabel}: {historyBanner.previousAuditId}
                    </Link>
                  </>
                ) : null}
              </span>
            </div>
            <Link
              to="/history"
              className="font-semibold text-[#4d6839] underline hover:text-[#141414]"
            >
              {t.historyViewAllBtn} →
            </Link>
          </div>
        )}

        {/* Top Action Bar (Hidden in Print) */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/advisor"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[9px] border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-[#fafafa] whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
            <span>{t.createAnotherBtn}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Report format switcher"
              className="inline-flex items-center rounded-[10px] border border-slate-200 bg-[#f4f5f5] p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('dashboard')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'dashboard'
                    ? 'bg-[#627e4a] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#141414]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Summary View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('bank_a4')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'bank_a4'
                    ? 'bg-[#627e4a] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#141414]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Official Bank A4 (JanSamarth)</span>
              </button>
            </div>

            <a
              href={`https://wa.me/?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] border border-[#627e4a] bg-white px-4 py-2.5 text-sm font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/10 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.shareWhatsappBtn}</span>
            </a>

            <button
              type="button"
              onClick={() => void handleDownloadGeneratedPdf(pdfHref, seal.audit_id)}
              disabled={isDownloadingBackendPdf || (isAuthenticated && !hasAcceptedTerms)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4d6839] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65"
            >
              {isDownloadingBackendPdf ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>{t.downloadingPdfBtn}</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.downloadPdfBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isAuthenticated && !hasAcceptedTerms}
              onClick={() => window.print()}
              title="Print Official A4 Bank Report"
              aria-label="Print Official A4 Bank Report"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#fafafa] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Printer className="h-4 w-4 text-[#4d6839]" aria-hidden="true" />
              <span className="hidden sm:inline">Print A4</span>
            </button>
          </div>
        </div>

        {downloadNotice && (
          <div
            role="status"
            className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#627e4a]/30 bg-[#627e4a]/10 px-4 py-2.5 text-xs font-semibold text-[#4d6839]"
          >
            <span>PDF ready: {downloadNotice.filename}</span>
            <a
              href={downloadNotice.url}
              download={downloadNotice.filename}
              className="underline hover:text-[#141414]"
            >
              Save / Open PDF File
            </a>
          </div>
        )}

        {downloadError && (
          <div
            role="alert"
            className="no-print mb-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            {downloadError}
          </div>
        )}

        {/* Official Bank A4 Sheet */}
        <div className={viewMode === 'bank_a4' ? 'block' : 'hidden print-only-bank-sheet'}>
          <BankDprSheet report={sheetReport} localPii={localPii} formattedAddress={district} />
        </div>

        {/* Interactive Fintech Dashboard View */}
        <div className={viewMode === 'dashboard' ? 'no-print' : 'hidden'}>
          {/* Header & Trust Badge */}
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-8 print-shadow-none">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500">
                  {t.reportHeaderLabel} · {profile.sector || 'Micro-Enterprise'}
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                  {businessType}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                  <span>
                    <strong className="font-semibold text-slate-900">
                      {t.applicantDetailsLabel}:
                    </strong>{' '}
                    {displayName}
                    {applicantPhone ? ` (${applicantPhone})` : ''}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                    <span>{district}</span>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    {t.categoryTagLabel}:{' '}
                    <strong className="font-medium text-slate-800">
                      {profile.category || 'Applicant'}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    {t.generatedOnLabel}: {formattedIssuedAt}
                  </span>
                </div>
              </div>

              {/* Verified Bankable Report Trust Badge */}
              <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-emerald-600/30 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 whitespace-nowrap">
                <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t.verifiedBadge}</span>
                <span className="font-mono text-[11px] text-emerald-700">({seal.audit_id})</span>
              </div>
            </div>

            {/* Cryptographic SHA-256 Audit Seal & QR Code */}
            <div className="mt-5 flex flex-col gap-3 rounded-[14px] border border-[#627e4a]/40 bg-[#627e4a]/8 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                {seal.qr_image_data_uri && (
                  <img
                    src={seal.qr_image_data_uri}
                    width={76}
                    height={76}
                    alt={`Verification QR for ${seal.audit_id}`}
                    className="h-[76px] w-[76px] shrink-0 rounded-lg border border-[#627e4a]/25 bg-white p-1"
                  />
                )}
                <div className="min-w-0 text-xs text-[#2b3c20]">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold tracking-wide text-[#4d6839]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.auditSealTitle}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-700">
                    {t.auditSealIdLabel}:{' '}
                    <strong className="font-mono text-[#141414]">{seal.audit_id}</strong>
                    {' | '}
                    {t.auditSealStatusLabel}:{' '}
                    <strong className="text-[#4d6839]">
                      {council.status || seal.audit_status}
                    </strong>
                    {' | '}
                    {t.auditSealDscrLabel}:{' '}
                    <strong className="font-mono-nums text-[#141414]">
                      {fin.dscr.dscr ?? 'N/A'}x
                    </strong>
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-slate-600">
                    {t.auditSealShaLabel}: {seal.sha256_fingerprint.slice(0, 32)}...
                  </p>
                  <p className="mt-0.5 text-[10px] italic text-slate-500">
                    {t.auditSealScanHint}
                  </p>
                </div>
              </div>

              <div className="no-print flex shrink-0 items-center gap-2 self-start sm:self-center">
                <Link
                  to={`/verify/${encodeURIComponent(seal.audit_id)}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border border-[#627e4a]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/10 whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.auditSealVerifyBtn}</span>
                </Link>
                <a
                  href={`/api/v1/verify/${encodeURIComponent(seal.audit_id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center justify-center rounded-[9px] bg-[#1e1e1e] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4d6839]"
                  title="Open verification certificate"
                  aria-label="Open verification certificate"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* 6 Dynamic Financial KPI Cards */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Total Project Outlay</span>
                  <Wallet className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                  {formatRs(cost.total_cost)}
                </p>
                <p className="font-mono-nums mt-1 text-xs text-slate-500">
                  CapEx {formatRs(cost.capex)} + WC {formatRs(cost.working_capital)}
                </p>
              </div>

              <div className="rounded-[14px] border border-[#627e4a]/30 bg-[#627e4a]/8 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#4d6839]">
                  <span>Govt Subsidy ({scheme.subsidy_pct}%)</span>
                  <Landmark className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#4d6839]">
                  {formatRs(cost.subsidy_amount)}
                </p>
                <p className="mt-1 truncate text-xs font-medium text-slate-700" title={scheme.scheme_name}>
                  {scheme.scheme_name}
                </p>
              </div>

              <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Net Bank Loan</span>
                  <IndianRupee className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                  {formatRs(cost.bank_loan)}
                </p>
                <p className="font-mono-nums mt-1 text-xs text-slate-500">
                  Promoter Margin: {formatRs(cost.promoter_margin)} ({scheme.promoter_margin_pct}%)
                </p>
              </div>

              <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Monthly EMI</span>
                  <IndianRupee className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                  {formatRs(fin.emi, true)}
                </p>
                <p className="font-mono-nums mt-1 text-xs text-slate-500">
                  {scheme.interest_rate_pct}% p.a. · {scheme.tenure_months} months
                </p>
              </div>

              <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>DSCR (Year 1)</span>
                  <TrendingUp className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#627e4a]">
                  {fin.dscr.dscr ? `${fin.dscr.dscr}x` : 'N/A'}
                </p>
                <p className="font-mono-nums mt-1 text-xs text-slate-500">
                  Cash Avail: {formatRs(fin.dscr.cash_available)}
                </p>
              </div>

              <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Break-Even &amp; Payback</span>
                  <CalendarClock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </div>
                <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                  {fin.breakeven.breakeven_capacity_pct
                    ? `${fin.breakeven.breakeven_capacity_pct}%`
                    : 'N/A'}
                </p>
                <p className="font-mono-nums mt-1 text-xs text-slate-500">
                  Payback:{' '}
                  {fin.breakeven.payback_month
                    ? `Month ${fin.breakeven.payback_month}`
                    : 'Beyond 12 months'}
                </p>
              </div>
            </div>
          </section>

          {/* Scheme Match + Advisory Summary */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 print-break-inside-avoid">
            <section className="rounded-[24px] border border-[#627e4a]/30 bg-[#627e4a]/8 p-6 lg:col-span-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#627e4a] text-white">
                  <Landmark className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#4d6839]">
                    {t.schemeTitle} · {scheme.tier}
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#141414]">
                    {scheme.scheme_name}
                  </h2>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#627e4a]/20 pt-4">
                <div>
                  <p className="text-xs font-medium text-slate-600">{t.schemeSubsidyRate}</p>
                  <p className="font-mono-nums mt-1 text-xl font-bold text-[#4d6839]">
                    {scheme.subsidy_pct}%
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">{t.schemeSubsidyAmount}</p>
                  <p className="font-mono-nums mt-1 text-xl font-bold text-[#4d6839]">
                    {formatRs(scheme.subsidy_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">{t.schemeNetLoan}</p>
                  <p className="font-mono-nums mt-1 text-xl font-bold text-[#141414]">
                    {formatRs(scheme.bank_loan_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">{t.schemeInterestTenure}</p>
                  <p className="font-mono-nums mt-1 text-sm font-bold text-[#141414]">
                    {scheme.interest_rate_pct}% p.a. · {scheme.tenure_months}m (
                    {scheme.moratorium_months}m morat.)
                  </p>
                </div>
              </div>

              <p className="mt-4 border-t border-[#627e4a]/20 pt-3 text-xs leading-relaxed text-slate-700">
                {scheme.rationale}
              </p>
            </section>

            <section className="flex flex-col justify-between rounded-[24px] border border-slate-200/80 bg-white p-6 lg:col-span-6">
              <div>
                <h2 className="font-display text-lg font-bold text-[#141414]">
                  {t.advisoryTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{advisory}</p>
              </div>

              {profile.local_market_insight && (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {t.marketInsightTitle}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {profile.local_market_insight}
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* 12-Month Projected Cash Flow Chart mapped from financial_analysis.cashflow.rows */}
          <section className="mt-6 rounded-[24px] border border-slate-200/80 bg-white p-6 print-break-inside-avoid">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">{t.chartTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.chartSubtitle}</p>
            </div>

            <div className="mt-6 h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={cashflowChartData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(val: number) => `Rs.${Math.round(val / 1000)}k`}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      formatRs(Number(value ?? 0)),
                      String(name ?? ''),
                    ]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                  <Bar
                    dataKey="revenue"
                    name={t.chartLegendRevenue}
                    fill="#627e4a"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="opex"
                    name="Operating Cost (OpEx)"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="net_cash"
                    name="Monthly Net Cash"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="closing_cash"
                    name="Closing Cash Balance"
                    stroke="#141414"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#141414' }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Itemized Project Cost Breakdown + 5-Year Viability Projection */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 print-break-inside-avoid">
            <section className="rounded-[24px] border border-slate-200/80 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#141414]">
                {t.costTableTitle}
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">{t.costItemCol}</th>
                      <th className="py-2.5 px-4">{t.costTypeCol}</th>
                      <th className="py-2.5 pl-4 text-right">{t.costAmountCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sheetReport.costBreakdown.map((row) => (
                      <tr key={row.item} className="hover:bg-[#fafafa]">
                        <td className="py-3 pr-4 font-medium text-[#141414]">{row.item}</td>
                        <td className="py-3 px-4 text-slate-600">{row.type}</td>
                        <td className="font-mono-nums py-3 pl-4 text-right font-semibold text-[#141414]">
                          {formatRs(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-[#fafafa] font-bold text-[#141414]">
                      <td className="py-3 pr-4" colSpan={2}>
                        Total Project Outlay
                      </td>
                      <td className="font-mono-nums py-3 pl-4 text-right text-[#4d6839]">
                        {formatRs(cost.total_cost)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <section className="rounded-[24px] border border-slate-200/80 bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#141414]">
                  Multi-Year Financial Viability
                </h2>
                {fin.projection.average_dscr_over_loan_life && (
                  <span className="font-mono-nums rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-2.5 py-0.5 text-xs font-bold text-[#4d6839]">
                    Avg DSCR: {fin.projection.average_dscr_over_loan_life}x
                  </span>
                )}
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3">Year</th>
                      <th className="py-2.5 px-3 text-right">Revenue</th>
                      <th className="py-2.5 px-3 text-right">PAT</th>
                      <th className="py-2.5 pl-3 text-right">DSCR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(fin.projection.years || []).map((yr) => (
                      <tr key={yr.year} className="hover:bg-[#fafafa]">
                        <td className="font-mono-nums py-2.5 pr-3 font-semibold text-[#141414]">
                          Year {yr.year}
                        </td>
                        <td className="font-mono-nums py-2.5 px-3 text-right text-slate-700">
                          {formatRs(yr.revenue)}
                        </td>
                        <td className="font-mono-nums py-2.5 px-3 text-right font-semibold text-[#4d6839]">
                          {formatRs(yr.pat)}
                        </td>
                        <td className="font-mono-nums py-2.5 pl-3 text-right font-semibold text-[#141414]">
                          {yr.dscr ? `${yr.dscr}x` : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  }

  // Sample Report preview fallback (/report/sample only)
  if (!sampleReport) {
    return isAuthenticated && !hasAcceptedTerms ? (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <TermsConsentGate />
      </main>
    ) : null;
  }

  const sampleWhatsappMessage = encodeURIComponent(
    `${t.brandName} - ${sampleReport.businessTitle}\n` +
      `${t.applicantDetailsLabel}: ${displayName}\n` +
      `${t.addressTagLabel}: ${sampleReport.district}\n` +
      `${t.kpiTotalCost}: ${formatINR(sampleReport.totalProjectCost)}\n` +
      `${t.schemeTitle}: ${sampleReport.schemeMatch.schemeName} (${sampleReport.schemeMatch.subsidyPercentage}% / ${formatINR(sampleReport.schemeMatch.subsidyAmount)})\n` +
      `${t.schemeNetLoan}: ${formatINR(sampleReport.schemeMatch.netLoanRequired)}\n` +
      `${t.kpiMonthlyProfit}: ${formatINR(sampleReport.expectedMonthlyProfit)} | ${t.kpiSafeEmi}: ${formatINR(sampleReport.safeMonthlyEmi)}`
  );

  const advisoryText = sampleReport.advisorySummary[language] || sampleReport.advisorySummary.en;
  const marketText =
    sampleReport.localMarketInsight[language] || sampleReport.localMarketInsight.en;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {isAuthenticated && !hasAcceptedTerms && <TermsConsentGate />}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/advisor"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[9px] border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-[#fafafa] whitespace-nowrap shrink-0"
        >
          <PlusCircle className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
          <span>{t.createAnotherBtn}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Report format switcher"
            className="inline-flex items-center rounded-[10px] border border-slate-200 bg-[#f4f5f5] p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('dashboard')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'dashboard'
                  ? 'bg-[#627e4a] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#141414]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Summary View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bank_a4')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'bank_a4'
                  ? 'bg-[#627e4a] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#141414]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Official Bank A4 (JanSamarth)</span>
            </button>
          </div>

          <a
            href={`https://wa.me/?text=${sampleWhatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] border border-[#627e4a] bg-white px-4 py-2.5 text-sm font-semibold text-[#4d6839] transition-colors hover:bg-[#627e4a]/10 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.shareWhatsappBtn}</span>
          </a>

          <button
            type="button"
            onClick={handleDownloadSamplePdf}
            disabled={isDownloadingSample || (isAuthenticated && !hasAcceptedTerms)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4d6839] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75"
          >
            {isDownloadingSample ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                <span>{t.downloadingPdfBtn}</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.downloadPdfBtn}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isAuthenticated && !hasAcceptedTerms}
            onClick={() => window.print()}
            title="Print Official A4 Bank Report"
            aria-label="Print Official A4 Bank Report"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#fafafa] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Printer className="h-4 w-4 text-[#4d6839]" aria-hidden="true" />
            <span className="hidden sm:inline">Print A4</span>
          </button>
        </div>
      </div>

      {downloadNotice && (
        <div
          role="status"
          className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#627e4a]/30 bg-[#627e4a]/10 px-4 py-2.5 text-xs font-semibold text-[#4d6839]"
        >
          <span>PDF ready: {downloadNotice.filename}</span>
          <a
            href={downloadNotice.url}
            download={downloadNotice.filename}
            className="underline hover:text-[#141414]"
          >
            Save / Open PDF File
          </a>
        </div>
      )}

      {downloadError && (
        <div
          role="alert"
          className="no-print mb-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
        >
          {downloadError}
        </div>
      )}

      <div className={viewMode === 'bank_a4' ? 'block' : 'hidden print-only-bank-sheet'}>
        <BankDprSheet
          report={sampleReport}
          localPii={localPii}
          formattedAddress={sampleReport.district}
        />
      </div>

      <div className={viewMode === 'dashboard' ? 'no-print' : 'hidden'}>
        <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-8 print-shadow-none">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500">
                {t.reportHeaderLabel} · {sampleReport.sector}
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                {sampleReport.businessTitle}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span>
                  <strong className="font-semibold text-slate-900">
                    {t.applicantDetailsLabel}:
                  </strong>{' '}
                  {displayName}
                  {applicantPhone ? ` (${applicantPhone})` : ''}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>{sampleReport.district}</span>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  {t.generatedOnLabel}: {formattedSampleDate}
                </span>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-emerald-600/30 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 whitespace-nowrap">
              <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{t.verifiedBadge}</span>
            </div>
          </div>

          {sampleReport.auditSeal && (
            <div className="mt-5 flex flex-col gap-3 rounded-[14px] border border-[#627e4a]/40 bg-[#627e4a]/8 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <img
                  src={sampleReport.auditSeal.qr_image_data_uri}
                  width={76}
                  height={76}
                  alt={`Verification QR for ${sampleReport.auditSeal.audit_id}`}
                  className="h-[76px] w-[76px] shrink-0 rounded-lg border border-[#627e4a]/25 bg-white p-1"
                />
                <div className="min-w-0 text-xs text-[#2b3c20]">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold tracking-wide text-[#4d6839]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.auditSealTitle}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-700">
                    {t.auditSealIdLabel}:{' '}
                    <strong className="font-mono text-[#141414]">
                      {sampleReport.auditSeal.audit_id}
                    </strong>
                    {' | '}
                    {t.auditSealDscrLabel}:{' '}
                    <strong className="font-mono-nums text-[#141414]">
                      {calculateReportDscr(sampleReport).toFixed(2)}x
                    </strong>
                  </p>
                </div>
              </div>
              <Link
                to={`/verify/${encodeURIComponent(sampleReport.auditSeal.audit_id)}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border border-[#627e4a]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#4d6839] hover:bg-[#627e4a]/10 whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.auditSealVerifyBtn}</span>
              </Link>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
              <p className="text-xs font-semibold text-slate-600">{t.kpiTotalCost}</p>
              <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                {formatINR(sampleReport.totalProjectCost)}
              </p>
            </div>
            <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
              <p className="text-xs font-semibold text-slate-600">{t.kpiMonthlyProfit}</p>
              <p className="font-mono-nums mt-2 text-2xl font-bold text-[#627e4a]">
                {formatINR(sampleReport.expectedMonthlyProfit)}
              </p>
            </div>
            <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
              <p className="text-xs font-semibold text-slate-600">{t.kpiSafeEmi}</p>
              <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                {formatINR(sampleReport.safeMonthlyEmi)}
              </p>
            </div>
            <div className="rounded-[14px] border border-slate-200/80 bg-[#fafafa] p-4">
              <p className="text-xs font-semibold text-slate-600">{t.kpiBreakEven}</p>
              <p className="font-mono-nums mt-2 text-2xl font-bold text-[#141414]">
                {sampleReport.breakEvenMonths} {t.monthsUnit}
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-[24px] border border-[#627e4a]/30 bg-[#627e4a]/8 p-6">
            <h2 className="font-display text-lg font-bold text-[#141414]">
              {sampleReport.schemeMatch.schemeName}
            </h2>
            <p className="mt-2 text-xs text-slate-700">
              {sampleReport.schemeMatch.eligibilityNote}
            </p>
          </section>
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#141414]">{t.advisoryTitle}</h2>
            <p className="mt-2 text-sm text-slate-700">{advisoryText}</p>
            <p className="mt-3 text-xs text-slate-600">{marketText}</p>
          </section>
        </div>

        <section className="mt-6 rounded-[24px] border border-slate-200/80 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">{t.chartTitle}</h2>
          <div className="mt-6 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={sampleReport.monthlyCashFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(val: number) => `Rs.${Math.round(val / 1000)}k`} />
                <Tooltip formatter={(value) => [formatINR(Number(value ?? 0))]} />
                <Legend />
                <Bar dataKey="revenue" name={t.chartLegendRevenue} fill="#627e4a" />
                <Bar dataKey="expenses" name={t.chartLegendExpense} fill="#94a3b8" />
                <Line
                  type="monotone"
                  dataKey="cumulativeProfit"
                  name={t.chartLegendProfit}
                  stroke="#141414"
                  strokeWidth={2}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </main>
  );
};
