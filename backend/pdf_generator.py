"""KVIC/PMEGP & JanSamarth A4 bankable DPR PDF compiler (WeasyPrint + fpdf2 fallback)."""

from __future__ import annotations

import base64
import html
import io
from decimal import Decimal
from pathlib import Path
from typing import Any

from config import settings


def _fmt_rs(value: Any) -> str:
    """Format an exact numeric/Decimal value strictly as 'Rs. X.XX' without math."""
    if value is None:
        return "N/A"
    if isinstance(value, Decimal):
        text = format(value, ",.2f")
    else:
        try:
            text = format(Decimal(str(value)), ",.2f")
        except Exception:
            text = str(value)
    return f"Rs. {text}"


def _fmt_val(value: Any, suffix: str = "") -> str:
    if value is None:
        return "N/A"
    if isinstance(value, Decimal):
        return f"{format(value, '.2f')}{suffix}"
    return f"{value}{suffix}"


def _build_cashflow_svg(rows: list[dict[str, Any]]) -> str:
    """Render an inline SVG 12-month Net Cash Flow bar chart from exact row values."""
    width = 680
    height = 190
    pad_left = 55
    pad_right = 20
    pad_top = 20
    pad_bottom = 30
    plot_w = width - pad_left - pad_right
    plot_h = height - pad_top - pad_bottom

    values = [float(Decimal(str(row["net_cash"]))) for row in rows[:12]]
    if not values:
        values = [0.0] * 12

    max_val = max(max(values), 0.0)
    min_val = min(min(values), 0.0)
    span = max(max_val - min_val, 1.0)
    zero_y = pad_top + (max_val / span) * plot_h

    bar_slot = plot_w / len(values)
    bar_w = bar_slot * 0.58

    bars_svg: list[str] = [
        f'<line x1="{pad_left}" y1="{zero_y:.1f}" x2="{width - pad_right}" '
        f'y2="{zero_y:.1f}" stroke="#475569" stroke-width="1"/>'
    ]
    for idx, val in enumerate(values):
        x = pad_left + idx * bar_slot + (bar_slot - bar_w) / 2
        bar_h = (abs(val) / span) * plot_h
        y = zero_y - bar_h if val >= 0 else zero_y
        color = "#059669" if val >= 0 else "#dc2626"
        bars_svg.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_w:.1f}" '
            f'height="{max(bar_h, 1.5):.1f}" fill="{color}" rx="2"/>'
        )
        label_x = x + bar_w / 2
        bars_svg.append(
            f'<text x="{label_x:.1f}" y="{height - 10}" text-anchor="middle" '
            f'font-size="9" fill="#334155">M{idx + 1}</text>'
        )

    bars_svg.append(
        f'<text x="{pad_left - 6}" y="{pad_top + 8}" text-anchor="end" '
        f'font-size="8" fill="#475569">{_fmt_rs(max_val)}</text>'
    )
    if min_val < 0:
        bars_svg.append(
            f'<text x="{pad_left - 6}" y="{height - pad_bottom}" text-anchor="end" '
            f'font-size="8" fill="#475569">{_fmt_rs(min_val)}</text>'
        )

    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" style="width:100%;height:auto;">'
        + "".join(bars_svg)
        + "</svg>"
    )


def _render_html(
    advisor_req: dict[str, Any],
    extracted_profile: dict[str, Any],
    scheme_match: dict[str, Any],
    financial_analysis: dict[str, Any],
    advisory_summary: str,
    audit_council: dict[str, Any],
    audit_seal: dict[str, Any],
) -> str:
    cost = financial_analysis["cashflow"]["cost"]
    dscr_res = financial_analysis["dscr"]
    breakeven = financial_analysis["breakeven"]
    emi_val = financial_analysis["emi"]
    years = financial_analysis["projection"]["years"][:3]
    rows = financial_analysis["cashflow"]["rows"]
    svg_chart = _build_cashflow_svg(rows)

    business_type = html.escape(
        str(extracted_profile.get("business_type", "MSME Enterprise"))
    )
    district = html.escape(str(advisor_req.get("district", "")))
    area_type = html.escape(str(advisor_req.get("area_type", "")).title())
    stage = html.escape(str(advisor_req.get("business_stage", "")).title())
    category = html.escape(str(advisor_req.get("category", "")))
    scheme_name = html.escape(str(scheme_match.get("scheme_name", "")))
    scheme_tier = html.escape(str(scheme_match.get("tier", "")))
    advisory_safe = html.escape(advisory_summary)
    audit_id = html.escape(str(audit_seal.get("audit_id", "")))
    sha256_hash = html.escape(str(audit_seal.get("sha256_fingerprint", "")))
    qr_uri = str(audit_seal.get("qr_image_data_uri", ""))
    audit_status = html.escape(str(audit_council.get("status", "VERIFIED")))

    year_rows_html = ""
    for yr in years:
        year_rows_html += (
            f"<tr>"
            f"<td>Year {yr['year']}</td>"
            f"<td class='num'>{_fmt_rs(yr['revenue'])}</td>"
            f"<td class='num'>{_fmt_rs(yr['opex'])}</td>"
            f"<td class='num'>{_fmt_rs(yr['ebitda'])}</td>"
            f"<td class='num'>{_fmt_rs(yr['pat'])}</td>"
            f"<td class='num'>{_fmt_rs(yr['debt_service'])}</td>"
            f"<td class='num'><strong>{_fmt_val(yr['dscr'])}</strong></td>"
            f"</tr>"
        )

    capex_list = extracted_profile.get("capex_items") or []
    capex_summary = ", ".join(
        html.escape(str(item.get("asset_name", "Asset"))) for item in capex_list[:5]
    ) or "Plant & Machinery"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Bankable DPR - {audit_id}</title>
<style>
  @page {{ size: A4; margin: 14mm 14mm 14mm 14mm; }}
  body {{ font-family: Arial, Helvetica, sans-serif; color: #0f172a; font-size: 10.5px; line-height: 1.4; }}
  .header {{ display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #065f46; padding-bottom: 10px; margin-bottom: 12px; }}
  .title-block h1 {{ margin: 0; font-size: 16px; color: #064e3b; letter-spacing: 0.3px; }}
  .title-block p {{ margin: 3px 0 0; font-size: 10px; color: #334155; }}
  .seal-box {{ border: 1.5px solid #059669; background: #ecfdf5; border-radius: 6px; padding: 6px 8px; display: flex; align-items: center; gap: 8px; min-width: 215px; }}
  .seal-box img {{ width: 58px; height: 58px; display: block; }}
  .seal-meta {{ font-size: 8.5px; color: #065f46; }}
  .seal-meta .badge {{ font-weight: bold; font-size: 9.5px; color: #047857; }}
  h2 {{ font-size: 11.5px; color: #064e3b; background: #f1f5f9; border-left: 3px solid #059669; padding: 4px 8px; margin: 12px 0 6px; }}
  table {{ width: 100%; border-collapse: collapse; margin-bottom: 8px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 4.5px 6px; text-align: left; }}
  th {{ background: #f8fafc; font-weight: bold; color: #1e293b; }}
  .num {{ text-align: right; font-variant-numeric: tabular-nums; }}
  .summary-strip {{ display: flex; gap: 10px; margin: 6px 0; }}
  .kpi {{ flex: 1; border: 1px solid #cbd5e1; border-radius: 4px; padding: 6px 8px; background: #f8fafc; }}
  .kpi .lbl {{ font-size: 8.5px; color: #475569; text-transform: uppercase; }}
  .kpi .val {{ font-size: 12px; font-weight: bold; color: #0f172a; margin-top: 2px; }}
  .advisory {{ border: 1px solid #d1fae5; background: #f0fdf4; border-radius: 4px; padding: 8px; margin-top: 6px; }}
  .sig-grid {{ display: flex; justify-content: space-between; gap: 18px; margin-top: 22px; }}
  .sig-col {{ flex: 1; border-top: 1px solid #475569; padding-top: 4px; text-align: center; font-size: 9px; color: #334155; }}
  .hash-footer {{ margin-top: 10px; font-size: 8px; color: #475569; word-break: break-all; border-top: 1px dashed #cbd5e1; padding-top: 5px; }}
</style>
</head>
<body>
  <div class="header">
    <div class="title-block">
      <h1>DETAILED PROJECT REPORT (KVIC / PMEGP &amp; JanSamarth Format)</h1>
      <p>GraminArtha AI Deterministic Bankability Assessment | {scheme_name}</p>
      <p><strong>Proposed Activity:</strong> {business_type} | <strong>Audit Status:</strong> {audit_status}</p>
    </div>
    <div class="seal-box">
      <img src="{qr_uri}" alt="Verification QR"/>
      <div class="seal-meta">
        <div class="badge">SHA-256 Verified</div>
        <div><strong>ID:</strong> {audit_id}</div>
        <div><strong>EMI:</strong> {_fmt_rs(emi_val)}/mo</div>
        <div><strong>Yr-1 DSCR:</strong> {_fmt_val(dscr_res.get('dscr'))}</div>
      </div>
    </div>
  </div>

  <h2>1. Beneficiary &amp; Unit Profile</h2>
  <table>
    <tr>
      <th>Applicant Name</th>
      <td>Applicant Details Entered Locally at Print / ______________________</td>
      <th>District &amp; Area</th>
      <td>{district} ({area_type})</td>
    </tr>
    <tr>
      <th>Contact / Aadhaar Ref</th>
      <td>Device-Only PII Privacy (Not Stored on Server)</td>
      <th>Social Category</th>
      <td>{category}</td>
    </tr>
    <tr>
      <th>Enterprise Activity</th>
      <td>{business_type} ({stage} Unit)</td>
      <th>Matched Scheme / Tier</th>
      <td>{scheme_name} ({scheme_tier})</td>
    </tr>
    <tr>
      <th>Key Machinery / Assets</th>
      <td colspan="3">{capex_summary}</td>
    </tr>
  </table>

  <h2>2. Project Cost &amp; Means of Finance Reconciliation</h2>
  <table>
    <tr>
      <th>Project Cost Component</th>
      <th class="num">Amount</th>
      <th>Means of Finance</th>
      <th class="num">Amount</th>
      <th class="num">Share (%)</th>
    </tr>
    <tr>
      <td>Fixed Capital Expenditure (CapEx)</td>
      <td class="num">{_fmt_rs(cost['capex'])}</td>
      <td>Promoter Margin Contribution</td>
      <td class="num">{_fmt_rs(cost['promoter_margin'])}</td>
      <td class="num">{_fmt_val(scheme_match.get('promoter_margin_pct'), '%')}</td>
    </tr>
    <tr>
      <td>Pre-operative Expenses</td>
      <td class="num">{_fmt_rs(cost['preoperative'])}</td>
      <td>Government Capital Subsidy</td>
      <td class="num">{_fmt_rs(cost['subsidy_amount'])}</td>
      <td class="num">{_fmt_val(scheme_match.get('subsidy_pct'), '%')}</td>
    </tr>
    <tr>
      <td>Working Capital Margin</td>
      <td class="num">{_fmt_rs(cost['working_capital'])}</td>
      <td>Net Bank Term Loan</td>
      <td class="num">{_fmt_rs(cost['bank_loan'])}</td>
      <td class="num">{_fmt_val(scheme_match.get('loan_pct'), '%')}</td>
    </tr>
    <tr>
      <th>Total Project Cost</th>
      <th class="num">{_fmt_rs(cost['total_cost'])}</th>
      <th>Total Means of Finance</th>
      <th class="num">{_fmt_rs(cost['total_cost'])}</th>
      <th class="num">100.00%</th>
    </tr>
  </table>

  <h2>3. Multi-Year Profitability, DSCR &amp; Break-Even Analysis</h2>
  <table>
    <tr>
      <th>Projection Period</th>
      <th class="num">Revenue</th>
      <th class="num">Operating Exp</th>
      <th class="num">EBITDA</th>
      <th class="num">Net Profit (PAT)</th>
      <th class="num">Debt Service</th>
      <th class="num">DSCR</th>
    </tr>
    {year_rows_html}
  </table>
  <div class="summary-strip">
    <div class="kpi"><div class="lbl">Monthly Loan EMI</div><div class="val">{_fmt_rs(emi_val)}</div></div>
    <div class="kpi"><div class="lbl">Break-Even Annual Revenue</div><div class="val">{_fmt_rs(breakeven.get('breakeven_annual_revenue'))}</div></div>
    <div class="kpi"><div class="lbl">Break-Even Capacity</div><div class="val">{_fmt_val(breakeven.get('breakeven_capacity_pct'), '%')}</div></div>
    <div class="kpi"><div class="lbl">Avg Loan-Life DSCR</div><div class="val">{_fmt_val(financial_analysis['projection'].get('average_dscr_over_loan_life'))}</div></div>
  </div>

  <h2>4. 12-Month Net Cash Flow Trajectory &amp; Executive Market Advisory</h2>
  <div style="border:1px solid #cbd5e1; border-radius:4px; padding:6px; background:#ffffff;">
    {svg_chart}
  </div>
  <div class="advisory">
    <strong>Executive Market &amp; Bankability Advisory:</strong> {advisory_safe}
  </div>

  <div class="sig-grid">
    <div class="sig-col">Applicant Signature<br/>(Verified Locally)</div>
    <div class="sig-col">DIC / KVIC / CSC Facilitator<br/>Seal &amp; Date</div>
    <div class="sig-col">Branch Manager Appraisal<br/>Lead Bank / JanSamarth</div>
  </div>
  <div class="hash-footer">
    <strong>Tamper-Proof SHA-256 Financial Fingerprint:</strong> {sha256_hash} |
    <strong>Verify Online:</strong> {html.escape(str(audit_seal.get('verify_url', '')))}
  </div>
</body>
</html>
"""


def _safe_ascii(text: Any) -> str:
    return str(text).encode("latin-1", "replace").decode("latin-1")


def _compile_with_fpdf2(
    output_path: Path,
    advisor_req: dict[str, Any],
    extracted_profile: dict[str, Any],
    scheme_match: dict[str, Any],
    financial_analysis: dict[str, Any],
    advisory_summary: str,
    audit_council: dict[str, Any],
    audit_seal: dict[str, Any],
) -> None:
    from fpdf import FPDF
    from fpdf.enums import XPos, YPos

    cost = financial_analysis["cashflow"]["cost"]
    dscr_res = financial_analysis["dscr"]
    breakeven = financial_analysis["breakeven"]
    emi_val = financial_analysis["emi"]
    years = financial_analysis["projection"]["years"][:3]
    rows = financial_analysis["cashflow"]["rows"]

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=12)
    pdf.add_page()

    # Header + Top-Right Emerald Verification Box
    pdf.set_font("Helvetica", "B", 13)
    pdf.set_text_color(6, 78, 59)
    pdf.cell(
        132,
        7,
        "DETAILED PROJECT REPORT (KVIC/PMEGP & JanSamarth)",
        new_x=XPos.RIGHT,
        new_y=YPos.TOP,
    )

    # Top-Right Verification Box
    box_x, box_y = 145, 10
    pdf.set_fill_color(236, 253, 245)
    pdf.set_draw_color(5, 150, 105)
    pdf.rect(box_x, box_y, 55, 24, style="DF")

    qr_uri = str(audit_seal.get("qr_image_data_uri", ""))
    if "base64," in qr_uri:
        qr_bytes = base64.b64decode(qr_uri.split("base64,", 1)[1])
        pdf.image(io.BytesIO(qr_bytes), x=box_x + 2, y=box_y + 2, w=20, h=20)

    pdf.set_xy(box_x + 23, box_y + 3)
    pdf.set_font("Helvetica", "B", 7.5)
    pdf.set_text_color(4, 120, 87)
    pdf.cell(30, 4, "SHA-256 Verified", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_x(box_x + 23)
    pdf.set_font("Helvetica", "", 6.5)
    pdf.cell(
        30,
        3.5,
        _safe_ascii(audit_seal.get("audit_id", "")),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.set_x(box_x + 23)
    pdf.cell(
        30,
        3.5,
        _safe_ascii(f"EMI: {_fmt_rs(emi_val)}"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.set_x(box_x + 23)
    pdf.cell(
        30,
        3.5,
        _safe_ascii(f"DSCR: {_fmt_val(dscr_res.get('dscr'))}"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )

    pdf.set_xy(10, 18)
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(51, 65, 85)
    pdf.cell(
        130,
        5,
        _safe_ascii(f"Scheme: {scheme_match.get('scheme_name', '')}"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.cell(
        130,
        5,
        _safe_ascii(
            f"Activity: {extracted_profile.get('business_type', 'MSME')} | Audit: {audit_council.get('status', 'VERIFIED')}"
        ),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(7)

    def section_title(title: str) -> None:
        pdf.set_fill_color(241, 245, 249)
        pdf.set_text_color(6, 78, 59)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(
            190,
            6.5,
            _safe_ascii(title),
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.ln(1.5)
        pdf.set_text_color(15, 23, 42)
        pdf.set_font("Helvetica", "", 8.5)

    # Section 1: Beneficiary & Unit Profile
    section_title("1. Beneficiary & Unit Profile")
    profile_rows = [
        ("Applicant Name", "Applicant Details Entered Locally at Print", "District / Area", f"{advisor_req.get('district', '')} ({advisor_req.get('area_type', '')})"),
        ("Category / Stage", f"{advisor_req.get('category', '')} / {advisor_req.get('business_stage', '')}", "Scheme Tier", str(scheme_match.get("tier", ""))),
    ]
    for k1, v1, k2, v2 in profile_rows:
        pdf.cell(34, 5.5, _safe_ascii(k1), border=1)
        pdf.cell(61, 5.5, _safe_ascii(v1), border=1)
        pdf.cell(32, 5.5, _safe_ascii(k2), border=1)
        pdf.cell(63, 5.5, _safe_ascii(v2), border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    # Section 2: Project Cost & Means of Finance
    section_title("2. Project Cost & Means of Finance Reconciliation")
    finance_rows = [
        ("CapEx", _fmt_rs(cost["capex"]), "Promoter Margin", _fmt_rs(cost["promoter_margin"])),
        ("Pre-operative", _fmt_rs(cost["preoperative"]), "Govt Subsidy", _fmt_rs(cost["subsidy_amount"])),
        ("Working Capital", _fmt_rs(cost["working_capital"]), "Net Bank Loan", _fmt_rs(cost["bank_loan"])),
        ("Total Project Cost", _fmt_rs(cost["total_cost"]), "Total Finance", _fmt_rs(cost["total_cost"])),
    ]
    for c_lbl, c_val, m_lbl, m_val in finance_rows:
        pdf.cell(48, 5.5, _safe_ascii(c_lbl), border=1)
        pdf.cell(47, 5.5, _safe_ascii(c_val), border=1, align="R")
        pdf.cell(48, 5.5, _safe_ascii(m_lbl), border=1)
        pdf.cell(
            47,
            5.5,
            _safe_ascii(m_val),
            border=1,
            align="R",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
    pdf.ln(3)

    # Section 3: Multi-Year Profitability & Break-Even
    section_title("3. Multi-Year Profitability, DSCR & Break-Even Analysis")
    headers = [("Period", 22), ("Revenue", 30), ("OpEx", 28), ("EBITDA", 28), ("PAT", 28), ("Debt Svc", 30), ("DSCR", 24)]
    pdf.set_font("Helvetica", "B", 8)
    for h_txt, h_w in headers:
        pdf.cell(h_w, 5.5, h_txt, border=1, align="R" if h_txt != "Period" else "L")
    pdf.ln()
    pdf.set_font("Helvetica", "", 8)
    for yr in years:
        pdf.cell(22, 5.5, f"Year {yr['year']}", border=1)
        pdf.cell(30, 5.5, _safe_ascii(_fmt_rs(yr["revenue"])), border=1, align="R")
        pdf.cell(28, 5.5, _safe_ascii(_fmt_rs(yr["opex"])), border=1, align="R")
        pdf.cell(28, 5.5, _safe_ascii(_fmt_rs(yr["ebitda"])), border=1, align="R")
        pdf.cell(28, 5.5, _safe_ascii(_fmt_rs(yr["pat"])), border=1, align="R")
        pdf.cell(30, 5.5, _safe_ascii(_fmt_rs(yr["debt_service"])), border=1, align="R")
        pdf.cell(
            24,
            5.5,
            _safe_ascii(_fmt_val(yr["dscr"])),
            border=1,
            align="R",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

    pdf.ln(1.5)
    pdf.cell(
        190,
        5.5,
        _safe_ascii(
            f"Monthly EMI: {_fmt_rs(emi_val)} | Break-Even Revenue: {_fmt_rs(breakeven.get('breakeven_annual_revenue'))} | Break-Even Capacity: {_fmt_val(breakeven.get('breakeven_capacity_pct'), '%')}"
        ),
        border=1,
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(3)

    # Section 4: 12-Month Net Cash Flow Bar Chart + Advisory + Signatures
    section_title("4. 12-Month Net Cash Flow Chart & Executive Market Advisory")
    chart_x, chart_y, chart_w, chart_h = 12, pdf.get_y() + 2, 186, 30
    pdf.rect(chart_x, chart_y, chart_w, chart_h)
    vals = [float(Decimal(str(r["net_cash"]))) for r in rows[:12]] or [0.0] * 12
    vmax = max(max(vals), 0.0)
    vmin = min(min(vals), 0.0)
    span = max(vmax - vmin, 1.0)
    zero_y = chart_y + 4 + (vmax / span) * (chart_h - 10)
    pdf.line(chart_x + 2, zero_y, chart_x + chart_w - 2, zero_y)
    slot = (chart_w - 8) / len(vals)
    for idx, v in enumerate(vals):
        bh = max((abs(v) / span) * (chart_h - 10), 0.8)
        bx = chart_x + 4 + idx * slot + slot * 0.2
        by = zero_y - bh if v >= 0 else zero_y
        if v >= 0:
            pdf.set_fill_color(5, 150, 105)
        else:
            pdf.set_fill_color(220, 38, 38)
        pdf.rect(bx, by, slot * 0.6, bh, style="F")

    pdf.set_y(chart_y + chart_h + 3)
    unicode_font_path = Path(r"C:\Windows\Fonts\Nirmala.ttc")
    if unicode_font_path.exists():
        try:
            pdf.add_font("Nirmala", "", str(unicode_font_path))
            pdf.set_font("Nirmala", "", 8.5)
            pdf.multi_cell(190, 4.8, f"Advisory: {advisory_summary}", border=1)
        except Exception:
            pdf.set_font("Helvetica", "", 8.5)
            pdf.multi_cell(190, 4.5, _safe_ascii(f"Advisory: {advisory_summary}"), border=1)
    else:
        pdf.set_font("Helvetica", "", 8.5)
        pdf.multi_cell(190, 4.5, _safe_ascii(f"Advisory: {advisory_summary}"), border=1)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.ln(6)

    y_sig = pdf.get_y() + 6
    pdf.line(12, y_sig, 64, y_sig)
    pdf.line(78, y_sig, 130, y_sig)
    pdf.line(144, y_sig, 196, y_sig)
    pdf.set_y(y_sig + 1)
    pdf.set_font("Helvetica", "", 7.5)
    pdf.cell(63, 4, "Applicant Signature (Local PII)", align="C")
    pdf.cell(64, 4, "DIC / KVIC / CSC Seal", align="C")
    pdf.cell(
        63,
        4,
        "Bank Branch Appraisal",
        align="C",
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(2)
    pdf.set_font("Helvetica", "", 6.5)
    pdf.multi_cell(
        190,
        3.5,
        _safe_ascii(
            f"SHA-256 Financial Fingerprint: {audit_seal.get('sha256_fingerprint', '')} | Verify: {audit_seal.get('verify_url', '')}"
        ),
    )

    pdf.output(str(output_path))


def generate_bank_dpr_pdf(
    advisor_req: dict[str, Any],
    extracted_profile: dict[str, Any],
    scheme_match: dict[str, Any],
    financial_analysis: dict[str, Any],
    advisory_summary: str,
    audit_council: dict[str, Any],
    audit_seal: dict[str, Any],
) -> Path:
    """Compile the official A4 bankable DPR PDF via WeasyPrint with fpdf2 fallback."""
    settings.ensure_directories()
    audit_id = str(audit_seal["audit_id"])
    output_path = settings.pdf_output_path / f"DPR_{audit_id}.pdf"

    html_doc = _render_html(
        advisor_req=advisor_req,
        extracted_profile=extracted_profile,
        scheme_match=scheme_match,
        financial_analysis=financial_analysis,
        advisory_summary=advisory_summary,
        audit_council=audit_council,
        audit_seal=audit_seal,
    )

    try:
        from weasyprint import HTML

        HTML(string=html_doc).write_pdf(str(output_path))
    except Exception:
        _compile_with_fpdf2(
            output_path=output_path,
            advisor_req=advisor_req,
            extracted_profile=extracted_profile,
            scheme_match=scheme_match,
            financial_analysis=financial_analysis,
            advisory_summary=advisory_summary,
            audit_council=audit_council,
            audit_seal=audit_seal,
        )

    return output_path
