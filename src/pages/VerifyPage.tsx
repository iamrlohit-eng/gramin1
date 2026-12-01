import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { AuditSeal } from '../types/dpr';

interface IntegrityCheckResponse {
  found: boolean;
  authentic: boolean;
  expectedHash?: string;
  recomputedHash?: string;
  error?: string;
}

function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export const VerifyPage: React.FC = () => {
  const { auditId } = useParams<{ auditId: string }>();
  const navigate = useNavigate();

  const [lookupInput, setLookupInput] = useState(auditId || '');
  const [record, setRecord] = useState<AuditSeal | null>(null);
  const [loading, setLoading] = useState(Boolean(auditId));
  const [notFoundError, setNotFoundError] = useState('');

  // Interactive tamper test inputs
  const [testBudget, setTestBudget] = useState('');
  const [testSubsidy, setTestSubsidy] = useState('');
  const [testNetLoan, setTestNetLoan] = useState('');
  const [checkingTamper, setCheckingTamper] = useState(false);
  const [tamperResult, setTamperResult] = useState<IntegrityCheckResponse | null>(null);

  useEffect(() => {
    const cleanId = (auditId || '').trim().toUpperCase();
    setLookupInput(cleanId);
    setTamperResult(null);

    if (!cleanId) {
      setRecord(null);
      setLoading(false);
      setNotFoundError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFoundError('');

    fetch(`/api/v1/verify/${encodeURIComponent(cleanId)}?format=json`)
      .then(async (res) => {
        const data = (await res.json()) as { verified?: boolean; record?: AuditSeal; error?: string };
        if (cancelled) return;
        if (!res.ok || !data.verified || !data.record) {
          setRecord(null);
          setNotFoundError(data.error || 'Invalid or Tampered DPR Audit ID');
        } else {
          setRecord(data.record);
          setTestBudget(String(data.record.total_budget));
          setTestSubsidy(String(data.record.subsidy_amount));
          setTestNetLoan(String(data.record.net_loan_required));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRecord(null);
          setNotFoundError('Unable to reach verification registry.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [auditId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupInput.trim().toUpperCase();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  const handleTamperCheck = async () => {
    if (!record) return;
    setCheckingTamper(true);
    try {
      const res = await fetch('/api/v1/verify/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        body: JSON.stringify({
          audit_id: record.audit_id,
          district: record.district,
          business_type: record.business_type,
          total_budget: Number(testBudget),
          subsidy_amount: Number(testSubsidy),
          net_loan: Number(testNetLoan),
          dscr: record.dscr,
          scheme_name: record.matched_scheme,
        }),
      });
      const data = (await res.json()) as IntegrityCheckResponse;
      setTamperResult(data);
    } catch {
      setTamperResult({ found: false, authentic: false, error: 'Verification request failed.' });
    } finally {
      setCheckingTamper(false);
    }
  };

  const handleResetTestValues = () => {
    if (!record) return;
    setTestBudget(String(record.total_budget));
    setTestSubsidy(String(record.subsidy_amount));
    setTestNetLoan(String(record.net_loan_required));
    setTamperResult(null);
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Top Sky-to-Meadow Framed Header */}
        <div className="relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
            <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-24 w-full">
              <path d="M0,150 Q350,80 700,130 T1200,115 L1200,200 L0,200 Z" fill="#88a66e" opacity="0.55" />
              <path d="M0,175 Q480,120 920,165 T1200,145 L1200,200 L0,200 Z" fill="#627e4a" opacity="0.7" />
            </svg>
          </div>

          <div className="relative z-10 rounded-[18px] border border-white/70 bg-white/85 p-5 backdrop-blur-xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SHA-256 Bank DPR Authenticity Verification</span>
              </div>

              <Link
                to="/report/sample"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4d6839] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Sample Report</span>
              </Link>
            </div>

            <h1 className="font-editorial mt-3 text-2xl font-normal tracking-tight text-[#141414] sm:text-3xl">
              Verify Bankable Project Report Seal
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Confirm cryptographic SHA-256 integrity of financial figures, subsidy amounts, and DSCR recorded on a GraminArtha DPR.
            </p>

            <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Enter Audit ID (e.g. GA-26091-A1B2C3D4)"
                  className="min-h-[44px] w-full rounded-[10px] border border-slate-300 bg-white pl-10 pr-4 font-mono text-sm text-[#141414] focus:border-[#627e4a] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4d6839] cursor-pointer"
              >
                Verify Audit ID
              </button>
            </form>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-6 rounded-[24px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Checking SHA-256 DPR Verification Registry...
          </div>
        )}

        {/* Error / Not Found State */}
        {!loading && notFoundError && (
          <div className="mt-6 rounded-[24px] border-2 border-red-200 bg-red-50/60 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-red-900">
                  Invalid or Unverified DPR Audit ID
                </h2>
                <p className="mt-1 text-sm text-red-800">{notFoundError}</p>
                <p className="mt-2 text-xs text-red-700">
                  Open a report in the Loan Advisor or Sample Report first to register its live SHA-256 verification seal.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Verified Record Card */}
        {!loading && record && (
          <div className="mt-6 space-y-6">
            <section className="rounded-[24px] border-2 border-[#627e4a] bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#627e4a]/12 px-3 py-1 text-xs font-bold text-[#4d6839]">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Authentic Bankable DPR Verified</span>
                  </div>
                  <h2 className="mt-2.5 font-display text-xl font-bold text-[#141414]">
                    {record.business_type}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {record.district} · Issued {record.timestamp}
                  </p>
                </div>

                <img
                  src={record.qr_image_data_uri}
                  alt={`QR Verification Code for ${record.audit_id}`}
                  className="h-24 w-24 shrink-0 rounded-xl border border-[#627e4a]/30 bg-white p-1"
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 rounded-[16px] border border-slate-200/80 bg-[#fafafa] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Bank Audit ID</p>
                  <p className="font-mono mt-0.5 text-sm font-bold text-[#141414]">{record.audit_id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Audit Status</p>
                  <p className="mt-0.5 text-sm font-bold text-[#4d6839]">{record.audit_status}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Matched Scheme</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#141414]">{record.matched_scheme}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Project Cost / Subsidy</p>
                  <p className="font-mono-nums mt-0.5 text-sm font-semibold text-[#141414]">
                    {formatINR(record.total_budget)} ({formatINR(record.subsidy_amount)} subsidy)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Net Bank Loan Required</p>
                  <p className="font-mono-nums mt-0.5 text-sm font-semibold text-[#141414]">
                    {formatINR(record.net_loan_required)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Debt Service Coverage Ratio (DSCR)</p>
                  <p className="font-mono-nums mt-0.5 text-sm font-semibold text-[#4d6839]">
                    {record.dscr.toFixed(2)}x
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-[12px] border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">SHA-256 Deterministic Fingerprint</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-700">
                  {record.sha256_fingerprint}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={`/api/v1/verify/${encodeURIComponent(record.audit_id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4d6839] hover:underline"
                >
                  <span>Open Raw Verification Certificate</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </section>

            {/* Live Tamper Integrity Verifier */}
            <section className="rounded-[24px] border border-slate-200/80 bg-[#fafafa] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#141414]">
                    Live Rupee-Level Tamper Check
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Test modifying any financial figure by even ₹1 to verify that the SHA-256 seal rejects altered documents.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetTestValues}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#141414] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset to Original</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Total Budget (₹)</label>
                  <input
                    type="number"
                    value={testBudget}
                    onChange={(e) => setTestBudget(e.target.value)}
                    className="font-mono-nums mt-1 min-h-[40px] w-full rounded-[9px] border border-slate-300 bg-white px-3 text-sm focus:border-[#627e4a] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Subsidy Amount (₹)</label>
                  <input
                    type="number"
                    value={testSubsidy}
                    onChange={(e) => setTestSubsidy(e.target.value)}
                    className="font-mono-nums mt-1 min-h-[40px] w-full rounded-[9px] border border-slate-300 bg-white px-3 text-sm focus:border-[#627e4a] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Net Bank Loan (₹)</label>
                  <input
                    type="number"
                    value={testNetLoan}
                    onChange={(e) => setTestNetLoan(e.target.value)}
                    className="font-mono-nums mt-1 min-h-[40px] w-full rounded-[9px] border border-slate-300 bg-white px-3 text-sm focus:border-[#627e4a] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleTamperCheck}
                  disabled={checkingTamper}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-[9px] bg-[#1e1e1e] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4d6839] cursor-pointer disabled:opacity-70"
                >
                  {checkingTamper ? 'Re-computing SHA-256...' : 'Re-compute SHA-256 & Verify Integrity'}
                </button>
              </div>

              {tamperResult && (
                <div
                  className={`mt-4 rounded-[14px] border p-4 text-xs ${
                    tamperResult.authentic
                      ? 'border-[#627e4a]/40 bg-[#627e4a]/10 text-[#3c522c]'
                      : 'border-red-300 bg-red-50 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {tamperResult.authentic ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#627e4a]" aria-hidden="true" />
                        <span>SHA-256 MATCH — Document figures are 100% authentic and unaltered.</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-red-700" aria-hidden="true" />
                        <span>TAMPER DETECTED — Re-computed SHA-256 hash does NOT match the issued bank seal!</span>
                      </>
                    )}
                  </div>
                  {tamperResult.recomputedHash && (
                    <p className="mt-2 break-all font-mono text-[11px] opacity-90">
                      Re-computed: {tamperResult.recomputedHash}
                    </p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
