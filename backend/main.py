"""FastAPI entrypoint and end-to-end async DPR orchestrator for GraminArtha AI."""

from __future__ import annotations

import html
import os
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

import audit_seal
import finance_engine
import llm_orchestrator
import pdf_generator
import rag_engine
import scheme_matcher
from config import settings
from models import AdvisorRequest, DPRGenerateResponse, Project, RunResponse


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_directories()
    rag_engine.ensure_knowledge_base_loaded(settings.knowledge_base_path)
    yield


app = FastAPI(
    title="GraminArtha AI - Bankable DPR & Financial Engine",
    version="1.0.0",
    lifespan=lifespan,
)

_allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
_app_url = (os.getenv("APP_URL") or "").strip().rstrip("/")
if _app_url and _app_url not in _allowed_origins:
    _allowed_origins.append(_app_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["*"],
)

settings.ensure_directories()
app.mount(
    "/static",
    StaticFiles(directory=str(settings.pdf_output_path)),
    name="static",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "GraminArtha AI"}


@app.post("/api/v1/calculate", response_model=RunResponse)
def calculate(project: Project) -> dict[str, Any]:
    return finance_engine.run(project)


@app.post("/api/v1/generate-dpr", response_model=DPRGenerateResponse)
async def generate_dpr(request: AdvisorRequest) -> DPRGenerateResponse:
    rag_context = rag_engine.retrieve_grounding_context(
        district=request.district,
        business_query=request.user_query,
        n_results=4,
    )

    try:
        extracted_profile = await llm_orchestrator.extract_unit_economics(
            user_query=request.user_query,
            district=request.district,
            total_budget=request.total_budget,
            rag_context=rag_context,
        )
    except llm_orchestrator.LLMProviderError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    scheme_match, project = scheme_matcher.evaluate_scheme_and_structure(
        advisor_req=request,
        extracted_unit_economics=extracted_profile,
    )

    financial_dict = finance_engine.run(project)
    financial_analysis = RunResponse.model_validate(financial_dict)
    serialized_financials = financial_analysis.model_dump(mode="json")

    structured_summary_data = {
        "district": request.district,
        "area_type": request.area_type,
        "business_stage": request.business_stage,
        "category": request.category,
        "business_type": extracted_profile.get("business_type", "MSME Unit"),
        "scheme_match": scheme_match,
        "project_cost": serialized_financials["cashflow"]["cost"],
        "emi": serialized_financials["emi"],
        "year1_dscr": serialized_financials["dscr"]["dscr"],
        "breakeven": serialized_financials["breakeven"],
        "flags": serialized_financials["flags"],
    }

    try:
        advisory_summary = await llm_orchestrator.generate_vernacular_advisory(
            language=request.language,
            structured_data=structured_summary_data,
            rag_context=rag_context,
        )
        audit_payload = {
            **structured_summary_data,
            "advisory_summary": advisory_summary,
            "projection_years": serialized_financials["projection"]["years"][:3],
        }
        audit_council = await llm_orchestrator.run_3_model_consensus_audit(
            dpr_payload=audit_payload,
            rag_context=rag_context,
        )
    except llm_orchestrator.LLMProviderError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    cost = financial_analysis.cashflow.cost
    seal = audit_seal.create_audit_seal(
        district=request.district,
        business_type=str(extracted_profile.get("business_type", "MSME Unit")),
        total_cost=cost.total_cost,
        subsidy_amount=cost.subsidy_amount,
        bank_loan=cost.bank_loan,
        dscr=financial_analysis.dscr.dscr,
        scheme_name=str(scheme_match["scheme_name"]),
        audit_status=str(audit_council["status"]),
    )

    pdf_path = pdf_generator.generate_bank_dpr_pdf(
        advisor_req=request.model_dump(mode="json"),
        extracted_profile=extracted_profile,
        scheme_match=scheme_match,
        financial_analysis=financial_dict,
        advisory_summary=advisory_summary,
        audit_council=audit_council,
        audit_seal=seal,
    )

    return DPRGenerateResponse(
        extracted_profile=extracted_profile,
        scheme_match=scheme_match,
        financial_analysis=financial_analysis,
        advisory_summary=advisory_summary,
        audit_council=audit_council,
        audit_seal=seal,
        pdf_url=f"/static/{pdf_path.name}",
    )


@app.get("/api/v1/verify/{audit_id}", response_class=HTMLResponse)
def verify_audit_seal(audit_id: str) -> HTMLResponse:
    record = audit_seal.VERIFIED_REPORTS_STORE.get(audit_id)
    if record is None:
        return HTMLResponse(
            status_code=404,
            content=f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>Not Found - {html.escape(audit_id)}</title></head>
<body style="font-family:Arial,sans-serif;padding:32px;background:#fef2f2;color:#7f1d1d;">
  <h2>Audit Seal Not Found</h2>
  <p>No active GraminArtha AI verification record found for ID: <strong>{html.escape(audit_id)}</strong>.</p>
</body></html>""",
        )

    return HTMLResponse(
        status_code=200,
        content=f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>GraminArtha AI Verification - {html.escape(record['audit_id'])}</title>
<style>
  body {{ font-family: Arial, Helvetica, sans-serif; background: #f0fdf4; color: #0f172a; margin: 0; padding: 24px; }}
  .card {{ max-width: 640px; margin: 0 auto; background: #ffffff; border: 2px solid #059669; border-radius: 10px; padding: 24px; box-shadow: 0 4px 16px rgba(5,150,105,0.12); }}
  .badge {{ display: inline-block; background: #059669; color: #fff; font-weight: bold; padding: 4px 10px; border-radius: 999px; font-size: 12px; }}
  h1 {{ font-size: 20px; color: #064e3b; margin: 12px 0 6px; }}
  table {{ width: 100%; border-collapse: collapse; margin-top: 14px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }}
  th {{ background: #f8fafc; width: 42%; }}
  .hash {{ margin-top: 14px; font-size: 11px; color: #475569; word-break: break-all; background: #f8fafc; padding: 8px; border-radius: 6px; }}
</style>
</head>
<body>
  <div class="card">
    <span class="badge">SHA-256 VERIFIED BANKABLE DPR</span>
    <h1>GraminArtha AI Verification Receipt</h1>
    <p>Deterministic financial totals independently sealed without storing user PII.</p>
    <table>
      <tr><th>Audit Seal ID</th><td><strong>{html.escape(record['audit_id'])}</strong></td></tr>
      <tr><th>Timestamp (UTC)</th><td>{html.escape(record['timestamp_utc'])}</td></tr>
      <tr><th>District &amp; Activity</th><td>{html.escape(record['district'])} &mdash; {html.escape(record['business_type'])}</td></tr>
      <tr><th>Matched Scheme</th><td>{html.escape(record['scheme_name'])}</td></tr>
      <tr><th>Total Project Cost</th><td>Rs. {html.escape(record['total_cost'])}</td></tr>
      <tr><th>Government Subsidy</th><td>Rs. {html.escape(record['subsidy_amount'])}</td></tr>
      <tr><th>Net Bank Loan</th><td>Rs. {html.escape(record['bank_loan'])}</td></tr>
      <tr><th>Year-1 DSCR</th><td>{html.escape(record['dscr'])}</td></tr>
      <tr><th>Consensus Audit Status</th><td>{html.escape(record['audit_status'])}</td></tr>
    </table>
    <div class="hash"><strong>SHA-256 Fingerprint:</strong> {html.escape(record['sha256_fingerprint'])}</div>
  </div>
</body>
</html>""",
    )
