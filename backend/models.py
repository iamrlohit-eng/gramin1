"""Pydantic request and response models for GraminArtha AI backend."""

from __future__ import annotations

from decimal import Decimal, InvalidOperation
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationInfo,
    field_serializer,
    field_validator,
    model_validator,
)


def _to_decimal(value: Any) -> Decimal:
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError) as error:
        raise ValueError("must be a finite decimal value") from error
    if not parsed.is_finite():
        raise ValueError("must be a finite decimal value")
    return parsed


Money = Annotated[Decimal, Field(ge=0, allow_inf_nan=False)]
Percent = Annotated[Decimal, Field(ge=0, allow_inf_nan=False)]
BoundedPercent = Annotated[Decimal, Field(ge=0, le=100, allow_inf_nan=False)]
Escalation = Annotated[Decimal, Field(gt=-100, allow_inf_nan=False)]


def _serialize_nested_decimals(value: Any) -> Any:
    if isinstance(value, Decimal):
        return format(value, ".2f")
    if isinstance(value, dict):
        return {k: _serialize_nested_decimals(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_serialize_nested_decimals(item) for item in value]
    return value


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_serializer("*", when_used="json")
    def serialize_decimals(self, value: Any) -> Any:
        return _serialize_nested_decimals(value)

    @field_validator("*", mode="before")
    @classmethod
    def convert_decimal_inputs(
        cls, value: Any, info: ValidationInfo
    ) -> Any:
        field = cls.model_fields.get(info.field_name)
        if field is not None and field.annotation is Decimal:
            return _to_decimal(value)
        return value


class CapexItem(APIModel):
    asset_name: str = Field(min_length=1)
    cost: Money
    life_years: int = Field(gt=0)


class OpexItem(APIModel):
    fixed_monthly: Money = Decimal("0")
    pct_of_revenue: Percent = Decimal("0")


class Project(APIModel):
    capex: list[CapexItem]
    preoperative: Money = Decimal("0")
    working_capital: Money = Decimal("0")
    loan_pct_of_cost: BoundedPercent
    subsidy_pct_of_cost: BoundedPercent = Decimal("0")
    interest_rate_pct: Percent
    tenure_months: int = Field(gt=0)
    moratorium_months: int = Field(default=0, ge=0)
    full_monthly_revenue: Money
    revenue_ramp_pct: list[BoundedPercent] = Field(min_length=12, max_length=12)
    opex: list[OpexItem] = Field(default_factory=list)
    tax_rate_pct: BoundedPercent
    opening_cash: Money
    projection_years: int = Field(default=7, ge=1)
    annual_price_escalation_pct: Escalation = Decimal("0")
    annual_cost_escalation_pct: Escalation = Decimal("0")

    @field_validator(
        "preoperative",
        "working_capital",
        "loan_pct_of_cost",
        "subsidy_pct_of_cost",
        "interest_rate_pct",
        "full_monthly_revenue",
        "tax_rate_pct",
        "moratorium_months",
        "opening_cash",
        "annual_price_escalation_pct",
        "annual_cost_escalation_pct",
        mode="before",
    )
    @classmethod
    def parse_decimal(
        cls, value: Any, info: ValidationInfo
    ) -> Decimal | int:
        if info.field_name == "moratorium_months":
            return value
        return _to_decimal(value)

    @model_validator(mode="after")
    def validate_financing_percentages(self) -> Project:
        if self.loan_pct_of_cost + self.subsidy_pct_of_cost > Decimal("100"):
            raise ValueError(
                "loan_pct_of_cost + subsidy_pct_of_cost must not exceed 100"
            )
        return self

    @field_validator("moratorium_months")
    @classmethod
    def validate_moratorium(
        cls, value: int, info: ValidationInfo
    ) -> int:
        tenure_months = info.data.get("tenure_months")
        if tenure_months is not None and value >= tenure_months:
            raise ValueError("must be less than tenure_months")
        return value

    @field_validator("revenue_ramp_pct", mode="before")
    @classmethod
    def parse_ramp_percentages(cls, values: Any) -> Any:
        if not isinstance(values, list):
            return values
        return [_to_decimal(value) for value in values]


class CashflowRow(APIModel):
    month: int
    revenue: Decimal
    opex: Decimal
    ebitda: Decimal
    interest: Decimal
    principal: Decimal
    debt_service: Decimal
    net_cash: Decimal
    closing_cash: Decimal
    depreciation: Decimal


class AmortizationRow(APIModel):
    month: int
    opening: Decimal
    interest: Decimal
    principal: Decimal
    payment: Decimal
    closing: Decimal


class ProjectCost(APIModel):
    capex: Decimal
    preoperative: Decimal
    working_capital: Decimal
    total_cost: Decimal
    bank_loan: Decimal
    subsidy_amount: Decimal
    promoter_margin: Decimal


class CashflowTotals(APIModel):
    revenue: Decimal
    opex: Decimal
    ebitda: Decimal
    interest: Decimal
    principal: Decimal
    debt_service: Decimal
    net_cash: Decimal
    depreciation: Decimal


class CashflowResult(APIModel):
    rows: list[CashflowRow]
    totals: CashflowTotals
    schedule: list[AmortizationRow]
    cost: ProjectCost


class DSCRResult(APIModel):
    pbt: Decimal
    tax: Decimal
    pat: Decimal
    cash_available: Decimal
    debt_service: Decimal
    dscr: Decimal | None


class BreakevenResult(APIModel):
    total_variable_opex: Decimal
    total_fixed_costs: Decimal
    contribution_margin_ratio: Decimal | None
    breakeven_annual_revenue: Decimal | None
    breakeven_capacity_pct: Decimal | None
    payback_month: int | None


class ProjectionYear(APIModel):
    year: int
    revenue: Decimal
    opex: Decimal
    ebitda: Decimal
    interest: Decimal
    principal: Decimal
    debt_service: Decimal
    depreciation: Decimal
    pbt: Decimal
    tax: Decimal
    pat: Decimal
    cash_available: Decimal
    dscr: Decimal | None


class ProjectionResult(APIModel):
    years: list[ProjectionYear]
    average_dscr_over_loan_life: Decimal | None


class SensitivityResult(APIModel):
    years: list[ProjectionYear]
    average_dscr_over_loan_life: Decimal | None


class FlagsResult(APIModel):
    dscr_below_1_25: bool
    negative_closing_cash: bool
    variable_cost_pct_at_least_100: bool


class RunResponse(APIModel):
    cashflow: CashflowResult
    dscr: DSCRResult
    breakeven: BreakevenResult
    emi: Decimal
    projection: ProjectionResult
    sensitivity: dict[str, SensitivityResult]
    flags: FlagsResult


class AdvisorRequest(APIModel):
    user_query: str = Field(min_length=1)
    language: Literal["en", "kn", "hi"]
    business_stage: Literal["new", "existing"]
    district: str = Field(min_length=1)
    area_type: Literal["rural", "urban"]
    total_budget: Money
    own_contribution: Money
    category: Literal["Women", "SC/ST", "OBC", "General"]

    @field_validator("user_query", "district")
    @classmethod
    def validate_non_blank_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be empty or whitespace")
        return cleaned

    @field_validator("total_budget", "own_contribution", mode="before")
    @classmethod
    def parse_money_fields(cls, value: Any) -> Decimal:
        return _to_decimal(value)

    @model_validator(mode="after")
    def validate_budget_and_contribution(self) -> AdvisorRequest:
        if self.total_budget <= Decimal("0"):
            raise ValueError("total_budget must be greater than zero")
        if self.own_contribution > self.total_budget:
            raise ValueError("own_contribution must not exceed total_budget")
        return self


class DPRGenerateResponse(APIModel):
    extracted_profile: dict[str, Any]
    scheme_match: dict[str, Any]
    financial_analysis: RunResponse
    advisory_summary: str
    audit_council: dict[str, Any]
    audit_seal: dict[str, Any]
    pdf_url: str
