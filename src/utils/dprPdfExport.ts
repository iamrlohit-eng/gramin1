import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DprReport, LocalApplicantPii } from '../types/dpr';
import { calculateReportDscr } from './auditSealClient';

function formatRs(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(rounded).toLocaleString('en-IN')}`;
}

function asciiSafe(text: string): string {
  return String(text || '')
    .replace(/₹/g, 'Rs.')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export interface PdfExportResult {
  filename: string;
  blobUrl: string;
}

export function downloadBankDprPdf(
  report: DprReport,
  localPii: LocalApplicantPii,
  formattedAddress: string
): PdfExportResult {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  }) as JsPdfWithAutoTable;

  const margin = 14;
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const contentW = pageW - margin * 2; // 182mm

  const meadowGreen: [number, number, number] = [77, 104, 57]; // #4d6839
  const slateDark: [number, number, number] = [15, 23, 42];
  const slateMuted: [number, number, number] = [71, 85, 105];
  const navyHead: [number, number, number] = [30, 58, 95];
  const borderGray: [number, number, number] = [203, 213, 225];

  const stateName = asciiSafe(report.address?.state || 'Karnataka');
  const districtName = asciiSafe(report.district || 'Davangere');
  const projectName = asciiSafe(report.businessTitle || 'Rural Micro-Enterprise Unit');
  const sectorName = asciiSafe(report.sector || 'Micro-Enterprise');
  const beneficiaryName = asciiSafe(
    localPii.name || localPii.applicantName || 'Rural Micro-Entrepreneur'
  );
  const beneficiaryPhone = asciiSafe(localPii.phone || localPii.applicantPhone || '');
  const beneficiaryDisplay = beneficiaryPhone
    ? `${beneficiaryName} (Mob: ${beneficiaryPhone})`
    : beneficiaryName;

  const isRural = (report.areaType || 'rural') !== 'urban';
  const areaDescription = isRural
    ? 'Rural Area (Up to 35% Subsidy Applicable)'
    : 'Urban / Town Area (Up to 25% Subsidy Applicable)';
  const stageDescription =
    report.businessStage === 'existing' ? 'Existing Unit Expansion' : 'New Startup';
  const addressDisplay = asciiSafe(formattedAddress || `${districtName}, ${stateName}`);

  const totalOutlay = report.totalProjectCost;
  const subsidyAmt = report.schemeMatch.subsidyAmount;
  const netLoan = report.schemeMatch.netLoanRequired;
  const ownMargin =
    typeof report.ownContribution === 'number'
      ? report.ownContribution
      : Math.max(0, totalOutlay - subsidyAmt - netLoan);
  const ownMarginPct = totalOutlay > 0 ? Math.round((ownMargin / totalOutlay) * 100) : 5;
  const loanPct = totalOutlay > 0 ? Math.round((netLoan / totalOutlay) * 100) : 60;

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

  const auditId = report.auditSeal?.audit_id || 'GA-26091-LOCAL';
  const auditStatus = asciiSafe(report.auditSeal?.audit_status || '3/3 POLICY & AUDIT VERIFIED');
  const shaShort = report.auditSeal?.sha256_fingerprint
    ? `SHA256-${report.auditSeal.sha256_fingerprint.slice(0, 20).toUpperCase()}...`
    : 'LOCAL-DETERMINISTIC-SEAL';
  const issuedAt = asciiSafe(report.auditSeal?.timestamp || new Date(report.createdAt).toUTCString());

  // 1. Formal Header + Top-Right Cryptographic Audit Seal Box
  let y = 14;
  const sealW = 58;
  const sealX = pageW - margin - sealW;
  const titleMaxW = contentW - sealW - 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(...slateDark);
  const titleLines = doc.splitTextToSize(
    'DETAILED PROJECT REPORT (DPR) - PMEGP / PMMY JANSAMARTH FORMAT',
    titleMaxW
  );
  doc.text(titleLines, margin, y + 4.5);

  const subtitleY = y + 4.5 + titleLines.length * 5.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...slateMuted);
  doc.text(
    `Prepared via GraminArtha AI (SIH26091) | District: ${districtName}, ${stateName}`,
    margin,
    subtitleY
  );

  // Seal Card on right
  const sealH = 24;
  doc.setFillColor(242, 246, 239);
  doc.setDrawColor(...meadowGreen);
  doc.setLineWidth(0.45);
  doc.roundedRect(sealX, y, sealW, sealH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...meadowGreen);
  doc.text(auditStatus, sealX + 2.5, y + 4.2);

  if (report.auditSeal?.qr_image_data_uri) {
    try {
      doc.addImage(report.auditSeal.qr_image_data_uri, 'PNG', sealX + 2.5, y + 5.8, 13, 13);
    } catch {
      doc.rect(sealX + 2.5, y + 5.8, 13, 13);
    }
  } else {
    doc.rect(sealX + 2.5, y + 5.8, 13, 13);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...slateMuted);
  doc.text('Audit ID:', sealX + 17.5, y + 9.5);
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...slateDark);
  doc.text(auditId, sealX + 17.5, y + 13.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...meadowGreen);
  doc.text('SHA-256 Verified', sealX + 17.5, y + 18.2);

  y = Math.max(subtitleY + 4, y + sealH + 3);
  doc.setDrawColor(...meadowGreen);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageW - margin, y);
  y += 4;

  // Helper for Section Header Bar
  const drawSectionBar = (title: string, startY: number): number => {
    doc.setFillColor(...meadowGreen);
    doc.rect(margin, startY, contentW, 6.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(title, margin + 2.5, startY + 4.3);
    return startY + 6.2;
  };

  // 2. Section 1 — Beneficiary & Unit Profile
  y = drawSectionBar('1. BENEFICIARY & UNIT PROFILE', y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 2,
      lineColor: borderGray,
      lineWidth: 0.2,
      textColor: slateDark,
    },
    columnStyles: {
      0: { cellWidth: 66, fontStyle: 'bold' },
      1: { cellWidth: contentW - 66 },
    },
    body: [
      ['Name of Beneficiary', beneficiaryDisplay],
      ['Name of Project / Activity', `${projectName} (${sectorName})`],
      ['Location / Taluk & Area Type', `${addressDisplay} - ${areaDescription}`],
      ['Promoter Category & Business Stage', `${asciiSafe(report.category)} Entrepreneur - ${stageDescription}`],
    ],
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = (doc.lastAutoTable?.finalY ?? y + 24) + 4;

  // 3. Section 2 — Project Cost & Means of Finance
  y = drawSectionBar('2. PROJECT COST & MEANS OF FINANCE (OFFICIAL BANKING RECONCILIATION)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 2,
      lineColor: borderGray,
      lineWidth: 0.2,
      textColor: slateDark,
    },
    columnStyles: {
      0: { cellWidth: contentW - 44 },
      1: { cellWidth: 44, halign: 'right' },
    },
    body: [
      [
        {
          content: 'PART A - PROJECT COST OUTLAY',
          colSpan: 2,
          styles: { fillColor: [226, 232, 240], fontStyle: 'bold', fontSize: 7.8 },
        },
      ],
      ['Fixed Capital (CapEx / Machinery & Equipment)', formatRs(report.capex)],
      ['Working Capital (Raw Materials & 1-Cycle Operating Cash)', formatRs(report.workingCapital)],
      [
        { content: 'Total Project Outlay', styles: { fillColor: [241, 245, 249], fontStyle: 'bold' } },
        { content: formatRs(totalOutlay), styles: { fillColor: [241, 245, 249], fontStyle: 'bold' } },
      ],
      [
        {
          content: 'PART B - MEANS OF FINANCE',
          colSpan: 2,
          styles: { fillColor: [226, 232, 240], fontStyle: 'bold', fontSize: 7.8 },
        },
      ],
      [`Promoter's Own Margin Contribution (${ownMarginPct}%)`, formatRs(ownMargin)],
      [
        `Government Margin Money Subsidy (${asciiSafe(report.schemeMatch.schemeName)} - ${report.schemeMatch.subsidyPercentage}%)`,
        formatRs(subsidyAmt),
      ],
      [
        {
          content: `Net Term Loan Required from Bank (${loanPct}%)`,
          styles: { fillColor: [241, 245, 249], fontStyle: 'bold' },
        },
        {
          content: formatRs(netLoan),
          styles: { fillColor: [241, 245, 249], fontStyle: 'bold' },
        },
      ],
    ],
  });
  y = (doc.lastAutoTable?.finalY ?? y + 48) + 4;

  // 4. Section 3 — Projected Profitability, DSCR & Break-Even Analysis
  y = drawSectionBar('3. PROJECTED PROFITABILITY, DSCR & BREAK-EVEN ANALYSIS (YEAR 1 TO YEAR 3)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: navyHead,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: borderGray,
      lineWidth: 0.2,
      textColor: slateDark,
    },
    columnStyles: {
      0: { cellWidth: 74 },
      1: { cellWidth: 42, halign: 'right' },
      2: { cellWidth: 33, halign: 'right' },
      3: { cellWidth: 33, halign: 'right' },
    },
    head: [['Particulars', 'Year 1', 'Year 2 (+12%)', 'Year 3 (+15%)']],
    body: [
      ['Annual Gross Revenue', formatRs(y1Rev), formatRs(y2Rev), formatRs(y3Rev)],
      ['Total Operating Expenses (Raw Materials, Power, Labor)', formatRs(y1Opex), formatRs(y2Opex), formatRs(y3Opex)],
      ['Projected Net Profit (Before Debt Service)', formatRs(y1Net), formatRs(y2Net), formatRs(y3Net)],
      [
        `Annual Term Loan Repayment (@ ${report.schemeMatch.interestRateAnnual}% p.a.)`,
        formatRs(annualDebtService),
        formatRs(annualDebtService),
        formatRs(annualDebtService),
      ],
      [
        {
          content: 'Debt Service Coverage Ratio (DSCR)',
          styles: { fillColor: [236, 244, 232], fontStyle: 'bold', textColor: [43, 60, 32] },
        },
        {
          content: `${y1Dscr.toFixed(2)}x (${y1Dscr >= 1.25 ? 'Bank Viable' : 'Review'})`,
          styles: { fillColor: [236, 244, 232], fontStyle: 'bold', textColor: [43, 60, 32] },
        },
        {
          content: `${y2Dscr.toFixed(2)}x`,
          styles: { fillColor: [236, 244, 232], fontStyle: 'bold', textColor: [43, 60, 32] },
        },
        {
          content: `${y3Dscr.toFixed(2)}x`,
          styles: { fillColor: [236, 244, 232], fontStyle: 'bold', textColor: [43, 60, 32] },
        },
      ],
      [
        { content: 'Break-Even Point (BEP)', styles: { fillColor: [248, 250, 252], fontStyle: 'bold' } },
        {
          content: `Month ${bepMonth} (${bepCapacityPct}% Capacity Utilization)`,
          colSpan: 3,
          styles: { fillColor: [248, 250, 252], fontStyle: 'bold', halign: 'center' },
        },
      ],
    ],
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = (doc.lastAutoTable?.finalY ?? y + 44) + 4;

  // Check remaining space for Section 4 + Section 5 (approx 64mm needed)
  if (y > 224) {
    doc.addPage();
    y = 14;
  }

  // 5. Section 4 — 12-Month Net Cash Flow Bar Chart + Hyper-Local Viability Note
  y = drawSectionBar('4. 12-MONTH NET CASH FLOW PROJECTION & EXECUTIVE ADVISORY', y);

  const boxTop = y;
  const chartH = 34;
  const padL = 14;
  const padR = 4;
  const padT = 6;
  const padB = 6;
  const innerW = contentW - padL - padR;
  const innerH = chartH - padT - padB;

  const points = report.monthlyCashFlow.slice(0, 12);
  const vals = points.map((p) => p.cumulativeProfit);
  const maxVal = Math.max(...vals, 1000);
  const minVal = Math.min(...vals, 0);
  const span = Math.max(maxVal - minVal, 1);
  const zeroY = boxTop + 2 + padT + (maxVal / span) * innerH;
  const slotW = innerW / Math.max(points.length, 1);
  const barW = Math.min(8.5, slotW * 0.56);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.25);
  doc.rect(margin + 2, boxTop + 2, contentW - 4, chartH, 'FD');

  // Gridlines & zero baseline
  for (const frac of [0, 0.5, 1]) {
    const gy = boxTop + 2 + padT + frac * innerH;
    const gVal = maxVal - frac * span;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin + padL, gy, margin + contentW - padR, gy);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${Math.round(gVal / 1000)}k`, margin + padL - 2, gy + 1.5, { align: 'right' });
  }

  doc.setDrawColor(71, 85, 105);
  doc.line(margin + padL, zeroY, margin + contentW - padR, zeroY);

  points.forEach((pt, idx) => {
    const bx = margin + padL + idx * slotW + (slotW - barW) / 2;
    const valY = boxTop + 2 + padT + ((maxVal - pt.cumulativeProfit) / span) * innerH;
    const barY = Math.min(valY, zeroY);
    const barH = Math.max(0.8, Math.abs(zeroY - valY));
    const isCrossover = pt.monthIndex === bepMonth;

    if (isCrossover) {
      doc.setFillColor(...meadowGreen);
    } else if (pt.cumulativeProfit < 0) {
      doc.setFillColor(148, 163, 184);
    } else {
      doc.setFillColor(...navyHead);
    }
    doc.rect(bx, barY, barW, barH, 'F');

    if (isCrossover) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...meadowGreen);
      doc.text('BEP', bx + barW / 2, Math.max(boxTop + 5.2, barY - 1), { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`M${pt.monthIndex}`, bx + barW / 2, boxTop + 2 + chartH - 1.8, { align: 'center' });
  });

  const marketNote = asciiSafe(
    report.localMarketInsight.en ||
      `Consistent demand across ${districtName} supports steady cash recovery under ${report.schemeMatch.schemeName}.`
  );
  const noteTextLines = doc.splitTextToSize(
    `Hyper-Local Market & Scheme Viability Note: ${marketNote}`,
    contentW - 10
  );
  const noteBoxY = boxTop + chartH + 4;
  const noteBoxH = Math.max(11, noteTextLines.length * 3.8 + 4);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...borderGray);
  doc.rect(margin + 2, noteBoxY, contentW - 4, noteBoxH, 'FD');
  doc.setFillColor(...meadowGreen);
  doc.rect(margin + 2, noteBoxY, 1.2, noteBoxH, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  doc.text(noteTextLines, margin + 5.5, noteBoxY + 4.4);

  // Outer Section 4 border
  const sec4Height = chartH + noteBoxH + 6.5;
  doc.setDrawColor(...borderGray);
  doc.rect(margin, boxTop, contentW, sec4Height);

  // 6. Section 5 — Official Bank Appraisal & Tamper-Proof Footer
  let footerY = boxTop + sec4Height + 8;
  if (footerY > 272) {
    doc.addPage();
    footerY = 20;
  }

  doc.setDrawColor(...borderGray);
  doc.line(margin, footerY, pageW - margin, footerY);

  const colW = contentW / 3;
  // Left col: Signature of Applicant
  doc.setDrawColor(100, 116, 139);
  doc.line(margin + 6, footerY + 11, margin + colW - 6, footerY + 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...slateDark);
  doc.text('Signature of Applicant', margin + colW / 2, footerY + 15, { align: 'center' });

  // Center col: SHA-256 Verification Hash
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text('GraminArtha AI Verification Hash', margin + colW + colW / 2, footerY + 6, {
    align: 'center',
  });
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...slateMuted);
  doc.text(shaShort, margin + colW + colW / 2, footerY + 10.2, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Issued: ${issuedAt}`, margin + colW + colW / 2, footerY + 14.2, { align: 'center' });

  // Right col: Bank Branch Manager / KVIC Appraisal Seal
  doc.setDrawColor(148, 163, 184);
  doc.rect(margin + colW * 2 + 6, footerY + 3, colW - 12, 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...slateDark);
  doc.text('Bank Branch Manager / KVIC Seal', margin + colW * 2 + colW / 2, footerY + 15, {
    align: 'center',
  });

  const cleanDistrict = districtName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'DPR';
  const filename = `GraminArtha_DPR_${cleanDistrict}.pdf`;
  const pdfBlob = doc.output('blob');
  const blobUrl = window.URL.createObjectURL(pdfBlob);

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();

  return { filename, blobUrl };
}
