from __future__ import annotations

import asyncio
import json
import sys
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import audit_seal
import finance_engine
import llm_orchestrator
import main
import rag_engine
import scheme_matcher
from models import AdvisorRequest, Project, RunResponse


def _sample_project(**overrides: object) -> Project:
    data: dict[str, object] = {
        "capex": [{"asset_name": "Equipment", "cost": "1000000", "life_years": 10}],
        "preoperative": "0",
        "working_capital": "0",
        "loan_pct_of_cost": "75",
        "interest_rate_pct": "12",
        "tenure_months": 60,
        "moratorium_months": 0,
        "full_monthly_revenue": "500000",
        "revenue_ramp_pct": ["100"] * 12,
        "opex": [{"fixed_monthly": "50000", "pct_of_revenue": "25"}],
        "tax_rate_pct": "25",
        "opening_cash": "500000",
    }
    data.update(overrides)
    return Project.model_validate(data)


def test_finance_engine_subsidy_and_breakeven() -> None:
    project = _sample_project(loan_pct_of_cost="60", subsidy_pct_of_cost="20")
    result = finance_engine.run(project)
    assert result["cashflow"]["cost"]["bank_loan"] == Decimal("600000.00")
    assert result["cashflow"]["cost"]["subsidy_amount"] == Decimal("200000.00")
    assert result["cashflow"]["cost"]["promoter_margin"] == Decimal("200000.00")
    assert result["breakeven"]["breakeven_annual_revenue"] is not None
    assert result["breakeven"]["payback_month"] == 4
    RunResponse.model_validate(result)


def test_scheme_matcher_pmegp_and_mudra() -> None:
    extracted = {
        "business_type": "Mandakki Processing Unit",
        "capex_items": [{"asset_name": "Roaster", "cost": 600000, "life_years": 7}],
        "working_capital": 200000,
        "full_monthly_revenue": 180000,
        "opex_items": {"fixed_monthly": 15000, "pct_of_revenue": 58},
        "revenue_ramp_pct": [60, 65, 70, 75, 80, 85, 90, 95, 100, 100, 100, 100],
    }

    req_new_rural_women = AdvisorRequest(
        user_query="Start a puffed rice mandakki unit in Harihar",
        language="kn",
        business_stage="new",
        district="Davangere",
        area_type="rural",
        total_budget=Decimal("800000"),
        own_contribution=Decimal("40000"),
        category="Women",
    )
    summary_pmegp, proj_pmegp = scheme_matcher.evaluate_scheme_and_structure(
        req_new_rural_women, extracted
    )
    assert "PMEGP" in summary_pmegp["scheme_name"]
    assert summary_pmegp["subsidy_pct"] == Decimal("35")
    assert summary_pmegp["loan_pct"] == Decimal("60.00")
    assert proj_pmegp.subsidy_pct_of_cost == Decimal("35")

    req_existing = AdvisorRequest(
        user_query="Expand existing flour mill",
        language="en",
        business_stage="existing",
        district="Davangere",
        area_type="urban",
        total_budget=Decimal("800000"),
        own_contribution=Decimal("80000"),
        category="General",
    )
    summary_mudra, proj_mudra = scheme_matcher.evaluate_scheme_and_structure(
        req_existing, extracted
    )
    assert "PM Mudra Yojana" in summary_mudra["scheme_name"]
    assert summary_mudra["tier"] == "Tarun"
    assert summary_mudra["subsidy_pct"] == Decimal("0")
    assert proj_mudra.loan_pct_of_cost == Decimal("90.00")


def test_rag_engine_loads_and_retrieves_davangere_context() -> None:
    count = rag_engine.ensure_knowledge_base_loaded()
    assert count >= 10
    ctx = rag_engine.retrieve_grounding_context(
        "Davangere", "dairy milk chilling unit in Harihar", n_results=3
    )
    assert "Davangere" in ctx or "PMEGP" in ctx


def test_llm_orchestrator_groq_and_ollama_failover(monkeypatch: pytest.MonkeyPatch) -> None:
    def _make_fake_client(responses: list[str]):
        idx = {"i": 0}

        async def _create(**_kwargs):
            text = responses[min(idx["i"], len(responses) - 1)]
            idx["i"] += 1
            return SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content=text))]
            )

        return SimpleNamespace(
            chat=SimpleNamespace(completions=SimpleNamespace(create=AsyncMock(side_effect=_create)))
        )

    # 1) Test Groq 3-model parallel consensus audit
    groq_payloads = [
        json.dumps({"verdict": "PASS", "summary": "DSCR healthy", "checks": ["DSCR>=1.25"]}),
        "<think>checking rules</think>" + json.dumps({"verdict": "PASS", "summary": "PMEGP valid", "checks": ["Margin OK"]}),
        json.dumps({"verdict": "PASS", "summary": "Zero drift", "checks": ["Exact match"]}),
    ]
    monkeypatch.setattr(
        llm_orchestrator, "_get_groq_client", lambda: _make_fake_client(groq_payloads)
    )
    audit_res = asyncio.run(
        llm_orchestrator.run_3_model_consensus_audit(
            {"emi": "12000.00"}, "Davangere context"
        )
    )
    assert audit_res["status"] == "3/3 PASS"
    assert audit_res["mode"] == "groq_cloud_council"

    # 2) Test automatic failover to Ollama when Groq errors/times out
    def _failing_groq():
        raise RuntimeError("Simulated Groq timeout")

    ollama_payloads = [
        json.dumps({"verdict": "PASS", "summary": "Offline DSCR check OK", "checks": ["OK"]}),
        json.dumps({"verdict": "PASS", "summary": "Offline policy check OK", "checks": ["OK"]}),
        json.dumps({"verdict": "PASS", "summary": "Offline clarity check OK", "checks": ["OK"]}),
    ]
    monkeypatch.setattr(llm_orchestrator, "_get_groq_client", _failing_groq)
    monkeypatch.setattr(
        llm_orchestrator, "_get_ollama_client", lambda: _make_fake_client(ollama_payloads)
    )
    failover_res = asyncio.run(
        llm_orchestrator.run_3_model_consensus_audit(
            {"emi": "12000.00"}, "Davangere context"
        )
    )
    assert failover_res["status"] == "OFFLINE_EDGE_PASS"
    assert failover_res["mode"] == "ollama_local_failover"


def test_end_to_end_generate_dpr_pdf_and_verify(monkeypatch: pytest.MonkeyPatch) -> None:
    async def _fake_extract(**_kwargs):
        return {
            "business_type": "Davangere Dairy & Milk Chilling Unit",
            "capex_items": [
                {"asset_name": "Bulk Milk Chiller 500L", "cost": 350000, "life_years": 8},
                {"asset_name": "Chaff Cutter & Milking Unit", "cost": 150000, "life_years": 7},
            ],
            "preoperative": 0,
            "working_capital": 100000,
            "full_monthly_revenue": 115000,
            "opex_items": {"fixed_monthly": 10000, "pct_of_revenue": 50},
            "revenue_ramp_pct": [60, 65, 70, 75, 80, 85, 90, 95, 100, 100, 100, 100],
        }

    async def _fake_advisory(**_kwargs):
        return "Your Davangere dairy unit qualifies for PMEGP 35% rural women subsidy on a Rs. 600000.00 project cost."

    async def _fake_audit(**_kwargs):
        return {
            "status": "3/3 PASS",
            "mode": "groq_cloud_council",
            "auditors": {
                "financial_viability_auditor": {"model": "llama-3.3-70b-versatile", "verdict": "PASS", "summary": "Viable", "checks": []},
                "policy_compliance_auditor": {"model": "qwen-qwq-32b", "verdict": "PASS", "summary": "Compliant", "checks": []},
                "clarity_and_drift_auditor": {"model": "llama-3.1-8b-instant", "verdict": "PASS", "summary": "Accurate", "checks": []},
            },
        }

    monkeypatch.setattr(llm_orchestrator, "extract_unit_economics", _fake_extract)
    monkeypatch.setattr(llm_orchestrator, "generate_vernacular_advisory", _fake_advisory)
    monkeypatch.setattr(llm_orchestrator, "run_3_model_consensus_audit", _fake_audit)

    with TestClient(main.app) as client:
        calc_resp = client.post(
            "/api/v1/calculate",
            json={
                "capex": [{"asset_name": "Equipment", "cost": "1000000", "life_years": 10}],
                "preoperative": "0",
                "working_capital": "0",
                "loan_pct_of_cost": "75",
                "interest_rate_pct": "12",
                "tenure_months": 60,
                "moratorium_months": 0,
                "full_monthly_revenue": "500000",
                "revenue_ramp_pct": ["100"] * 12,
                "opex": [{"fixed_monthly": "50000", "pct_of_revenue": "25"}],
                "tax_rate_pct": "25",
                "opening_cash": "500000",
            },
        )
        assert calc_resp.status_code == 200
        assert calc_resp.json()["cashflow"]["cost"]["bank_loan"] == "750000.00"

        dpr_resp = client.post(
            "/api/v1/generate-dpr",
            json={
                "user_query": "Start a milk chilling dairy unit in Harihar taluk",
                "language": "en",
                "business_stage": "new",
                "district": "Davangere",
                "area_type": "rural",
                "total_budget": "600000",
                "own_contribution": "30000",
                "category": "Women",
            },
        )
        assert dpr_resp.status_code == 200
        body = dpr_resp.json()
        audit_id = body["audit_seal"]["audit_id"]
        assert audit_id.startswith("GA-26091-")
        assert body["audit_seal"]["qr_image_data_uri"].startswith("data:image/png;base64,")
        assert body["scheme_match"]["subsidy_pct"] == "35.00"
        assert body["scheme_match"]["subsidy_amount"] == "210000.00"

        reloaded_store = audit_seal._load_store()
        assert audit_id in reloaded_store

        pdf_file = Path(main.settings.pdf_output_path) / f"DPR_{audit_id}.pdf"
        assert pdf_file.exists()
        assert pdf_file.stat().st_size > 1000

        static_resp = client.get(body["pdf_url"])
        assert static_resp.status_code == 200
        assert static_resp.content.startswith(b"%PDF-")

        verify_resp = client.get(f"/api/v1/verify/{audit_id}")
        assert verify_resp.status_code == 200
        assert audit_id in verify_resp.text
        assert "SHA-256 VERIFIED" in verify_resp.text


def test_knowledge_base_integrity_and_fractional_budget_reconciliation() -> None:
    kb_path = BACKEND_DIR / "data" / "knowledge_base.json"
    with kb_path.open("r", encoding="utf-8") as handle:
        records = json.load(handle)
    assert len(records) >= 10
    ids = [r["id"] for r in records]
    assert len(ids) == len(set(ids))
    for rec in records:
        assert rec["content"].strip()
        assert rec["title"].strip()

    req = AdvisorRequest(
        user_query="Start a small flour and spice mill in Jagalur",
        language="kn",
        business_stage="new",
        district="Davangere",
        area_type="rural",
        total_budget=Decimal("333333.33"),
        own_contribution=Decimal("20000.00"),
        category="Women",
    )
    extracted = {
        "business_type": "Flour & Spice Mill",
        "capex_items": [
            {"asset_name": "Pulverizer", "cost": "0.01", "life_years": 7},
            {"asset_name": "Destoner", "cost": "200000", "life_years": 8},
            {"asset_name": "Sealer", "cost": "100000", "life_years": 5},
        ],
        "preoperative": "0",
        "working_capital": "0",
        "full_monthly_revenue": "95000",
        "opex_items": [{"fixed_monthly": "9000", "pct_of_revenue": "55"}],
        "revenue_ramp_pct": [60, 65, 70, 75, 80, 85, 90, 95, 100, 100, 100, 100],
    }
    _summary, proj = scheme_matcher.evaluate_scheme_and_structure(req, extracted)
    cost = finance_engine.project_cost(proj)
    assert cost["total_cost"] == Decimal("333333.33")
