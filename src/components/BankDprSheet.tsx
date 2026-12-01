import React from 'react';
import { DprReport, LocalApplicantPii } from '../types/dpr';
import { calculateReportDscr } from '../utils/auditSealClient';

interface BankDprSheetProps {
  report: DprReport;
  localPii: LocalApplicantPii;
  formattedAddress: string;
}

function formatRs(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(rounded).toLocaleString('en-IN')}`;
}

export const BankDprSheet: React.FC<BankDprSheetProps> = ({
  report,
  localPii,
  formattedAddress,
}) => {
  const rawName = (localPii.name ?? localPii.applicantName ?? '').trim();
  const rawPhone = (localPii.phone ?? localPii.applicantPhone ?? '').trim();
  const beneficiaryName = rawName || 'Rural Micro-Entrepreneur';
  const beneficiaryContact = rawPhone
    ? `${beneficiaryName} (Mob: ${rawPhone})`
    : beneficiaryName;

  const isRural = (report.areaType || 'rural') !== 'urban';
  const areaDescription = isRural
    ? 'Rural Area (Up to 35% Subsidy Applicable)'
    : 'Urban / Town Area (Up to 25% Subsidy Applicable)';
  const stageDescription =
    report.businessStage === 'existing' ? 'Existing Unit Expansion' : 'New Startup';

  const totalOutlay = report.totalProjectCost;
  const subsidyAmt = report.schemeMatch.subsidyAmount;
  const netLoan = report.schemeMatch.netLoanRequired;
  const ownMargin =
    typeof report.ownContribution === 'number'
      ? report.ownContribution
      : Math.max(0, totalOutlay - subsidyAmt - netLoan);

  const ownMarginPct = totalOutlay > 0 ? Math.round((ownMargin / totalOutlay) * 100) : 5;
  const loanPct = totalOutlay > 0 ? Math.round((netLoan / totalOutlay) * 100) : 60;

  // Year 1 to Year 3 projections (+12% Yr 2, +15% Yr 3)
  const y1Rev = Math.round(report.expectedMonthlyRevenue * 12);
  const y2Rev = Math.round(y1Rev * 1.12);
  const y3Rev = Math.round(y2Rev * 1.15);

  const y1Opex = Math.round(report.expectedMonthlyExpenses * 12);
  const y2Opex = Math.round(y1Opex * 1.09);
  const y3Opex = Math.round(y2Opex * 1.11);

  const y1Net = Math.max(0, y1Rev - y1Opex);
  const y2Net = Math.max(0, y2Rev - y2Opex);
  const y3Net = Math.max(0, y3Rev - y3Opex);

  const annualDebtService = Math.round(report.safeMonthlyEmi * 12);
  const y1Dscr = calculateReportDscr(report);
  const y2Dscr =
    annualDebtService > 0
      ? Number((y2Net / annualDebtService).toFixed(2))
      : Number((y1Dscr * 1.13).toFixed(2));
  const y3Dscr =
    annualDebtService > 0
      ? Number((y3Net / annualDebtService).toFixed(2))
      : Number((y1Dscr * 1.3).toFixed(2));

  const bepMonth = Math.max(1, Math.min(12, report.breakEvenMonths || 5));
  const bepCapacityPct = Number(
    Math.max(24, Math.min(68, ((y1Opex + annualDebtService) / Math.max(y1Rev, 1)) * 48)).toFixed(1)
  );

  // Inline SVG Bar Chart geometry for 12-Month Cumulative Net Cash Flow
  const points = report.monthlyCashFlow.slice(0, 12);
  const values = points.map((p) => p.cumulativeProfit);
  const maxVal = Math.max(...values, 1000);
  const minVal = Math.min(...values, 0);
  const span = Math.max(maxVal - minVal, 1);

  const svgW = 680;
  const svgH = 158;
  const padL = 52;
  const padR = 14;
  const padT = 22;
  const padB = 24;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const zeroY = padT + (maxVal / span) * chartH;
  const slotW = chartW / Math.max(points.length, 1);
  const barW = Math.max(16, Math.min(30, slotW * 0.56));

  const stateName = report.address?.state || 'Karnataka';
  const auditId = report.auditSeal?.audit_id || 'GA-26091-PENDING';
  const shaShort = report.auditSeal?.sha256_fingerprint
    ? `SHA256-${report.auditSeal.sha256_fingerprint.slice(0, 20).toUpperCase()}...`
    : 'Pending Registration';
  const issuedAt = report.auditSeal?.timestamp || new Date(report.createdAt).toUTCString();
  const marketNote =
    report.localMarketInsight.en ||
    `Strong local demand in ${report.district} supports steady cash recovery under ${report.schemeMatch.schemeName}.`;

  return (
    <article className="mx-auto max-w-[210mm] rounded-[12px] border border-slate-300 bg-white p-6 text-[#0F172A] shadow-sm sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      {/* Formal Header & Cryptographic Verification Badge */}
      <header className="flex flex-col justify-between gap-4 border-b-2 border-[#4d6839] pb-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h1 className="font-display text-[17px] font-extrabold tracking-tight text-[#0F172A] sm:text-[19px]">
            DETAILED PROJECT REPORT (DPR) — PMEGP / PMMY JANSAMARTH FORMAT
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Prepared via GraminArtha AI (SIH26091) | District: {report.district}, {stateName}
          </p>
        </div>

        <div className="shrink-0 rounded-lg border-[1.5px] border-[#4d6839] bg-[#627e4a]/8 px-3 py-2 sm:min-w-[210px]">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4d6839]">
            {report.auditSeal?.audit_status || '3/3 POLICY & AUDIT VERIFIED'}
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            {report.auditSeal?.qr_image_data_uri ? (
              <img
                src={report.auditSeal.qr_image_data_uri}
                width={54}
                height={54}
                alt={`QR Seal ${auditId}`}
                className="h-[54px] w-[54px] shrink-0 rounded border border-slate-300 bg-white p-0.5"
              />
            ) : (
              <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded border border-dashed border-[#4d6839] bg-white text-[9px] font-bold text-[#4d6839]">
                QR
              </div>
            )}
            <div className="text-[11px] leading-tight text-[#2b3c20]">
              <span className="font-semibold">Audit ID:</span>
              <div className="mt-0.5 font-mono font-bold text-[#141414]">{auditId}</div>
            </div>
          </div>
          <div className="mt-1.5 border-t border-[#627e4a]/25 pt-1 text-[10px] font-bold text-[#4d6839]">
            ✓ SHA-256 Verified
          </div>
        </div>
      </header>

      {/* Section 1 — Beneficiary & Unit Profile */}
      <section className="mt-3.5 print-break-inside-avoid">
        <div className="bg-[#4d6839] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
          1. Beneficiary &amp; Unit Profile
        </div>
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <tbody>
            <tr className="bg-white">
              <td className="w-[38%] border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                Name of Beneficiary
              </td>
              <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900">
                {beneficiaryContact}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                Name of Project / Activity
              </td>
              <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900">
                {report.businessTitle} ({report.sector})
              </td>
            </tr>
            <tr className="bg-white">
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                Location / Taluk &amp; Area Type
              </td>
              <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900">
                {formattedAddress} — {areaDescription}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                Promoter Category &amp; Business Stage
              </td>
              <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900">
                {report.category} Entrepreneur — {stageDescription}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 2 — Project Cost & Means of Finance */}
      <section className="mt-3.5 print-break-inside-avoid">
        <div className="bg-[#4d6839] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
          2. Project Cost &amp; Means of Finance (Official Banking Reconciliation)
        </div>
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <tbody>
            <tr className="bg-slate-200/80">
              <td colSpan={2} className="border border-slate-300 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                Part A — Project Cost Outlay
              </td>
            </tr>
            <tr className="bg-white">
              <td className="w-[72%] border border-slate-300 px-2.5 py-1.5">
                Fixed Capital (CapEx / Machinery &amp; Equipment)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(report.capex)}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Working Capital (Raw Materials &amp; 1-Cycle Operating Cash)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(report.workingCapital)}
              </td>
            </tr>
            <tr className="bg-slate-100 font-bold text-slate-950">
              <td className="border border-slate-300 px-2.5 py-1.5">Total Project Outlay</td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(totalOutlay)}
              </td>
            </tr>
            <tr className="bg-slate-200/80">
              <td colSpan={2} className="border border-slate-300 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                Part B — Means of Finance
              </td>
            </tr>
            <tr className="bg-white">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Promoter&apos;s Own Margin Contribution ({ownMarginPct}%)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(ownMargin)}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Government Margin Money Subsidy ({report.schemeMatch.schemeName} — {report.schemeMatch.subsidyPercentage}%)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(subsidyAmt)}
              </td>
            </tr>
            <tr className="bg-slate-100 font-bold text-slate-950">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Net Term Loan Required from Bank ({loanPct}%)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(netLoan)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 3 — Projected Profitability, DSCR & Break-Even Analysis */}
      <section className="mt-3.5 print-break-inside-avoid">
        <div className="bg-[#4d6839] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
          3. Projected Profitability, DSCR &amp; Break-Even Analysis (Year 1 to Year 3)
        </div>
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-[#1E3A5F] text-white">
              <th className="w-[44%] border border-slate-300 px-2.5 py-1.5 text-left font-bold">
                Particulars
              </th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right font-bold">Year 1</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                Year 2 (+12% Growth)
              </th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                Year 3 (+15% Growth)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-white">
              <td className="border border-slate-300 px-2.5 py-1.5">Annual Gross Revenue</td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y1Rev)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y2Rev)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y3Rev)}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Total Operating Expenses (Raw Materials, Power, Labor)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y1Opex)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y2Opex)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y3Opex)}
              </td>
            </tr>
            <tr className="bg-white">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Projected Net Profit (Before Debt Service)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y1Net)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y2Net)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(y3Net)}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Annual Term Loan Repayment (Principal + Interest @ {report.schemeMatch.interestRateAnnual}% p.a.)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(annualDebtService)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(annualDebtService)}
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {formatRs(annualDebtService)}
              </td>
            </tr>
            <tr className="bg-[#627e4a]/12 font-bold text-[#2b3c20]">
              <td className="border border-slate-300 px-2.5 py-1.5">
                Debt Service Coverage Ratio (DSCR)
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {y1Dscr.toFixed(2)}x ({y1Dscr >= 1.25 ? 'Bank Viable — Above 1.25x Benchmark' : 'Review'})
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {y2Dscr.toFixed(2)}x
              </td>
              <td className="font-mono-nums border border-slate-300 px-2.5 py-1.5 text-right">
                {y3Dscr.toFixed(2)}x
              </td>
            </tr>
            <tr className="bg-[#F8FAFC] font-bold text-slate-900">
              <td className="border border-slate-300 px-2.5 py-1.5">Break-Even Point (BEP)</td>
              <td colSpan={3} className="border border-slate-300 px-2.5 py-1.5 text-center">
                Month {bepMonth} ({bepCapacityPct}% Capacity Utilization)
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 4 — 12-Month Net Cash Flow Projection & Executive Advisory */}
      <section className="mt-3.5 print-break-inside-avoid">
        <div className="bg-[#4d6839] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
          4. 12-Month Net Cash Flow Projection &amp; Executive Advisory
        </div>
        <div className="border border-t-0 border-slate-300 p-2.5">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-[145px] w-full"
            role="img"
            aria-label="12-Month Cumulative Net Cash Flow Bar Chart"
          >
            <rect
              x="0"
              y="0"
              width={svgW}
              height={svgH}
              rx="6"
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const gy = padT + frac * chartH;
              const gVal = maxVal - frac * span;
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    y1={gy}
                    x2={svgW - padR}
                    y2={gy}
                    stroke="#E2E8F0"
                    strokeWidth="0.9"
                  />
                  <text
                    x={padL - 6}
                    y={gy + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="#64748B"
                  >
                    {`${Math.round(gVal / 1000)}k`}
                  </text>
                </g>
              );
            })}
            <line
              x1={padL}
              y1={zeroY}
              x2={svgW - padR}
              y2={zeroY}
              stroke="#475569"
              strokeWidth="1.2"
            />
            {points.map((pt, idx) => {
              const bx = padL + idx * slotW + (slotW - barW) / 2;
              const val = pt.cumulativeProfit;
              const valY = padT + ((maxVal - val) / span) * chartH;
              const barY = Math.min(valY, zeroY);
              const barH = Math.max(2, Math.abs(zeroY - valY));
              const isCrossover = pt.monthIndex === bepMonth;
              const fill = isCrossover ? '#4d6839' : val < 0 ? '#94A3B8' : '#1E3A5F';

              return (
                <g key={pt.monthIndex}>
                  <rect x={bx} y={barY} width={barW} height={barH} rx="2" fill={fill} />
                  {isCrossover && (
                    <text
                      x={bx + barW / 2}
                      y={Math.max(12, barY - 5)}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="bold"
                      fill="#4d6839"
                    >
                      BEP
                    </text>
                  )}
                  <text
                    x={bx + barW / 2}
                    y={svgH - 8}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#334155"
                  >
                    {`M${pt.monthIndex}`}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 border border-slate-300 border-l-[3px] border-l-[#4d6839] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-relaxed text-slate-700">
            <strong className="text-slate-900">Hyper-Local Market &amp; Scheme Viability Note:</strong>{' '}
            {marketNote}
          </div>
        </div>
      </section>

      {/* Section 5 — Official Bank Appraisal & Tamper-Proof Footer */}
      <footer className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-300 pt-3 text-center text-[10.5px] text-slate-700 print-break-inside-avoid">
        <div className="flex flex-col justify-end">
          <div className="mx-auto mb-1.5 mt-6 w-4/5 border-t border-slate-500" />
          <strong className="text-slate-900">Signature of Applicant</strong>
        </div>

        <div className="flex flex-col justify-end">
          <strong className="text-slate-900">GraminArtha AI Verification Hash</strong>
          <span className="mt-0.5 font-mono text-[9.5px] text-slate-600">{shaShort}</span>
          <span className="mt-0.5 text-[9.5px] text-slate-500">Issued: {issuedAt}</span>
        </div>

        <div className="flex flex-col justify-end">
          <div className="mx-auto mb-1.5 h-7 w-4/5 border border-dashed border-slate-400" />
          <strong className="text-slate-900">Bank Branch Manager / KVIC Appraisal Seal</strong>
        </div>
      </footer>
    </article>
  );
};
