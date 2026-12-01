"""Reproducible sample project matching the FINANCE_LOGIC golden case."""

from models import Project


project: Project = Project.model_validate(
    {
        "capex": [
            {
                "asset_name": "Plant and equipment",
                "cost": "8400000",
                "life_years": 10,
            }
        ],
        "preoperative": "0",
        "working_capital": "0",
        "loan_pct_of_cost": "75",
        "interest_rate_pct": "10.5",
        "tenure_months": 78,
        "moratorium_months": 0,
        "full_monthly_revenue": "354167",
        "revenue_ramp_pct": ["100"] * 12,
        "opex": [],
        "tax_rate_pct": "0",
        "opening_cash": "500000",
    }
)
