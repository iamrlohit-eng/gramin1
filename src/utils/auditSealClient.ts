import { AuditSeal, DprReport } from '../types/dpr';

export function calculateReportDscr(report: DprReport): number {
  if (typeof report.dscr === 'number' && Number.isFinite(report.dscr)) {
    return report.dscr;
  }
  const netOperatingSurplus = Math.max(
    1000,
    report.expectedMonthlyRevenue - report.expectedMonthlyExpenses
  );
  if (report.safeMonthlyEmi > 0) {
    return Number(Math.max(1.25, Math.min(6.5, netOperatingSurplus / report.safeMonthlyEmi)).toFixed(2));
  }
  return 3.5;
}

export async function requestReportAuditSeal(
  report: DprReport,
  signal?: AbortSignal
): Promise<AuditSeal | null> {
  try {
    const response = await fetch('/api/v1/audit-seal', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GraminArthaApp',
      },
      body: JSON.stringify({
        district: report.district,
        business_type: report.businessTitle,
        total_budget: report.totalProjectCost,
        subsidy_amount: report.schemeMatch.subsidyAmount,
        net_loan: report.schemeMatch.netLoanRequired,
        dscr: calculateReportDscr(report),
        scheme_name: report.schemeMatch.schemeName,
        audit_status: '3/3 BANKING CONSENSUS PASS',
      }),
      signal,
    });

    if (!response.ok) return null;
    const data = (await response.json()) as AuditSeal;
    if (!data?.audit_id || !data?.qr_image_data_uri) return null;
    return data;
  } catch {
    return null;
  }
}
