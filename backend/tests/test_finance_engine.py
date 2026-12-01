from __future__ import annotations

import sys
from decimal import Decimal
from pathlib import Path

import pytest
from pydantic import ValidationError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from api import calculate
from finance_engine import amortization, emi, irr, npv, q, run
from example import project as golden_project
from models import Project, RunResponse


def sample_project(**overrides: object) -> Project:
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
        "opex": [
            {"fixed_monthly": "50000", "pct_of_revenue": "25"}
        ],
        "tax_rate_pct": "25",
        "opening_cash": "500000",
    }
    data.update(overrides)
    return Project.model_validate(data)


def test_golden_emi_and_irr() -> None:
    assert emi(Decimal("1000000"), Decimal("12"), 60) == Decimal("22244.45")
    assert irr([Decimal("-100"), Decimal("110")]) == Decimal("10.00")
    assert npv(Decimal("10"), [Decimal("-100"), Decimal("110")]) == Decimal("0.00")


def test_irr_bounds_and_long_period_edge_cases() -> None:
    assert irr([Decimal("-100"), Decimal("100"), Decimal("0")]) == Decimal("0.00")
    long_flows = [Decimal("-100")] + [Decimal("0")] * 499 + [Decimal("100")]
    assert irr(long_flows) == Decimal("0.00")
    with pytest.raises(ValueError, match="not bracketed"):
        irr([Decimal("-100"), Decimal("1500")])


def test_golden_sample_project() -> None:
    result = run(golden_project)
    assert result["cashflow"]["cost"]["total_cost"] == Decimal("8400000.00")
    assert result["cashflow"]["cost"]["bank_loan"] == Decimal("6300000.00")
    assert result["emi"] == Decimal("111782.42")
    assert result["dscr"]["dscr"] == Decimal("3.17")


def test_subsidy_splits_project_cost_and_validates_financing_limit() -> None:
    project = sample_project(
        loan_pct_of_cost="60",
        subsidy_pct_of_cost="20",
    )
    cost = run(project)["cashflow"]["cost"]
    assert cost["bank_loan"] == Decimal("600000.00")
    assert cost["subsidy_amount"] == Decimal("200000.00")
    assert cost["promoter_margin"] == Decimal("200000.00")
    with pytest.raises(ValidationError):
        sample_project(loan_pct_of_cost="80", subsidy_pct_of_cost="20.01")


def test_breakeven_analysis_and_payback_are_returned() -> None:
    result = run(sample_project())
    breakeven = result["breakeven"]
    assert breakeven["total_variable_opex"] == Decimal("1500000.00")
    assert breakeven["contribution_margin_ratio"] == Decimal("0.75")
    assert breakeven["breakeven_annual_revenue"] == (
        q(breakeven["total_fixed_costs"] / Decimal("0.75"))
    )
    assert breakeven["breakeven_capacity_pct"] is not None
    assert breakeven["payback_month"] == 4
    assert RunResponse.model_validate(result).breakeven.model_dump() == breakeven


def test_amortization_invariants_with_moratorium() -> None:
    schedule = amortization(Decimal("1000000"), Decimal("12"), 60, 6)
    assert schedule[-1]["closing"] == Decimal("0.00")
    assert sum(row["principal"] for row in schedule) == Decimal("1000000.00")
    for row in schedule:
        assert row["payment"] == row["principal"] + row["interest"]


def test_zero_rate_and_last_month_moratorium_boundary() -> None:
    schedule = amortization(Decimal("100"), Decimal("0"), 5, 4)
    assert schedule[0]["payment"] == Decimal("0.00")
    assert schedule[-1]["principal"] == Decimal("100.00")
    assert schedule[-1]["closing"] == Decimal("0.00")
    assert emi(Decimal("100"), Decimal("0"), 4) == Decimal("25.00")


def test_run_is_deterministic_and_serializes_decimals_as_strings() -> None:
    project = sample_project()
    first = RunResponse.model_validate(run(project)).model_dump_json()
    second = RunResponse.model_validate(run(project)).model_dump_json()
    assert first == second
    assert '"bank_loan":"750000.00"' in first


def test_zero_revenue_month_and_projection_defaults() -> None:
    project = sample_project(
        revenue_ramp_pct=["0"] + ["100"] * 11,
        projection_years=7,
    )
    result = run(project)
    assert result["cashflow"]["rows"][0]["revenue"] == Decimal("0.00")
    assert len(result["projection"]["years"]) == 7
    assert result["projection"]["years"][0]["dscr"] is not None


def test_annual_escalation_and_yearly_loan_schedule_alignment() -> None:
    project = sample_project(
        annual_price_escalation_pct="10",
        annual_cost_escalation_pct="5",
    )
    result = run(project)
    year_one, year_two = result["projection"]["years"][:2]
    assert year_two["revenue"] > year_one["revenue"]
    assert year_two["interest"] < year_one["interest"]
    assert result["cashflow"]["rows"][0]["revenue"] == year_one["revenue"] / 12


def test_projection_extends_through_longer_loan_life() -> None:
    project = sample_project(tenure_months=120, projection_years=2)
    result = run(project)
    assert len(result["projection"]["years"]) == 10


def test_depreciation_stops_after_asset_useful_life() -> None:
    project = sample_project(projection_years=12)
    years = run(project)["projection"]["years"]
    assert years[9]["depreciation"] == Decimal("99999.96")
    assert years[10]["depreciation"] == Decimal("0.00")
    assert years[11]["depreciation"] == Decimal("0.00")


def test_api_result_model_serializes_decimal_values_as_strings() -> None:
    response = RunResponse.model_validate(calculate(sample_project()))
    payload = response.model_dump_json()
    assert '"emi":"' in payload
    assert '"bank_loan":"750000.00"' in payload
    assert '"revenue":"500000.00"' in payload


def test_sensitivity_and_flags_are_returned() -> None:
    result = run(sample_project(opex=[{"fixed_monthly": "1", "pct_of_revenue": "100"}]))
    assert set(result["sensitivity"]) == {
        "revenue_down_10_pct",
        "revenue_down_20_pct",
        "interest_up_1_pct",
        "opex_up_10_pct",
    }
    assert result["flags"]["variable_cost_pct_at_least_100"] is True
    assert "dscr_below_1_25" in result["flags"]
    assert "negative_closing_cash" in result["flags"]


def test_negative_cash_and_no_debt_service_flags() -> None:
    negative_cash = run(
        sample_project(
            opening_cash="0",
            opex=[{"fixed_monthly": "1000000", "pct_of_revenue": "0"}],
        )
    )
    no_debt = run(sample_project(loan_pct_of_cost="0"))
    assert negative_cash["flags"]["negative_closing_cash"] is True
    assert no_debt["dscr"]["dscr"] is None
    assert no_debt["projection"]["average_dscr_over_loan_life"] is None


@pytest.mark.parametrize(
    "changes",
    [
        {"loan_pct_of_cost": "100.01"},
        {"subsidy_pct_of_cost": "100.01"},
        {"interest_rate_pct": "-0.01"},
        {"tenure_months": 0},
        {"moratorium_months": 60},
        {"tax_rate_pct": "100.01"},
        {"revenue_ramp_pct": ["100"] * 11},
        {"opening_cash": "-1"},
        {"full_monthly_revenue": "NaN"},
        {"full_monthly_revenue": "Infinity"},
        {"revenue_ramp_pct": ["Infinity"] + ["100"] * 11},
        {"capex": [{"asset_name": "Equipment", "cost": "Infinity", "life_years": 10}]},
        {"opex": [{"fixed_monthly": "NaN", "pct_of_revenue": "0"}]},
    ],
)
def test_invalid_project_inputs_are_rejected(changes: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        sample_project(**changes)


def test_validation_error_points_to_the_invalid_field() -> None:
    with pytest.raises(ValidationError) as error:
        sample_project(loan_pct_of_cost="101")
    assert error.value.errors()[0]["loc"] == ("loan_pct_of_cost",)


def test_negative_loan_and_nonpositive_tenure_are_rejected() -> None:
    with pytest.raises(ValueError):
        amortization(Decimal("-1"), Decimal("1"), 12)
    with pytest.raises(ValueError):
        emi(Decimal("1"), Decimal("1"), 0)


def test_full_loan_financing() -> None:
    result = run(sample_project(loan_pct_of_cost="100"))
    assert result["cashflow"]["cost"]["bank_loan"] == Decimal("1000000.00")
    assert result["cashflow"]["cost"]["promoter_margin"] == Decimal("0.00")
