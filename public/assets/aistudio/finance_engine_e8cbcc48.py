"""Deterministic Decimal-based project finance calculations."""

from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP, localcontext
from typing import Any


ZERO = Decimal("0")
ONE = Decimal("1")
HUNDRED = Decimal("100")
CENT = Decimal("0.01")
TWELVE = Decimal("12")
DSCR_THRESHOLD = Decimal("1.25")


def _decimal(value: Decimal | int | str) -> Decimal:
    return Decimal(str(value))


def q(value: Decimal) -> Decimal:
    with localcontext() as context:
        context.prec = 50
        return value.quantize(CENT, rounding=ROUND_HALF_UP)


def pow_int(base: Decimal, exponent: int) -> Decimal:
    if exponent < 0:
        raise ValueError("exponent must be non-negative")
    with localcontext() as context:
        context.prec = 50
        result = ONE
        for _ in range(exponent):
            result *= base
        return result


def emi(principal: Decimal, annual_rate_pct: Decimal, months: int) -> Decimal:
    if months <= 0:
        raise ValueError("months must be greater than zero")
    with localcontext() as context:
        context.prec = 50
        principal = _decimal(principal)
        annual_rate_pct = _decimal(annual_rate_pct)
        if principal < ZERO:
            raise ValueError("principal must be non-negative")
        if annual_rate_pct < ZERO:
            raise ValueError("annual_rate_pct must be non-negative")
        if annual_rate_pct == ZERO:
            return q(principal / months)
        monthly_rate = annual_rate_pct / Decimal("1200")
        factor = pow_int(ONE + monthly_rate, months)
        return q(principal * monthly_rate * factor / (factor - ONE))


def amortization(
    principal: Decimal,
    annual_rate_pct: Decimal,
    months: int,
    moratorium_months: int = 0,
) -> list[dict[str, Decimal | int]]:
    if months <= 0:
        raise ValueError("months must be greater than zero")
    if moratorium_months < 0 or moratorium_months >= months:
        raise ValueError("moratorium_months must be between zero and months - 1")
    with localcontext() as context:
        context.prec = 50
        opening = q(_decimal(principal))
        annual_rate_pct = _decimal(annual_rate_pct)
        if opening < ZERO:
            raise ValueError("principal must be non-negative")
        if annual_rate_pct < ZERO:
            raise ValueError("annual_rate_pct must be non-negative")
        monthly_rate = annual_rate_pct / Decimal("1200")
        repay_months = months - moratorium_months
        payment_amount = emi(opening, annual_rate_pct, repay_months)
        rows: list[dict[str, Decimal | int]] = []

        for month in range(1, months + 1):
            interest = q(opening * monthly_rate)
            if month <= moratorium_months:
                principal_paid = ZERO
                payment = interest
                closing = opening
            else:
                principal_paid = payment_amount - interest
                if month == months or principal_paid > opening:
                    principal_paid = opening
                payment = principal_paid + interest
                closing = opening - principal_paid
            rows.append(
                {
                    "month": month,
                    "opening": opening,
                    "interest": interest,
                    "principal": principal_paid,
                    "payment": payment,
                    "closing": closing,
                }
            )
            opening = closing

        return rows


def project_cost(project: Any) -> dict[str, Decimal]:
    with localcontext() as context:
        context.prec = 50
        capex = q(sum((_decimal(item.cost) for item in project.capex), ZERO))
        preoperative = q(_decimal(project.preoperative))
        working_capital = q(_decimal(project.working_capital))
        total_cost = capex + preoperative + working_capital
        bank_loan = q(total_cost * _decimal(project.loan_pct_of_cost) / HUNDRED)
        subsidy_amount = q(
            total_cost * _decimal(project.subsidy_pct_of_cost) / HUNDRED
        )
        return {
            "capex": capex,
            "preoperative": preoperative,
            "working_capital": working_capital,
            "total_cost": total_cost,
            "bank_loan": bank_loan,
            "subsidy_amount": subsidy_amount,
            "promoter_margin": total_cost - bank_loan - subsidy_amount,
        }


def _monthly_cashflow(
    project: Any,
    schedule: list[dict[str, Decimal | int]],
    year_number: int = 1,
    revenue_multiplier: Decimal = ONE,
    opex_multiplier: Decimal = ONE,
) -> list[dict[str, Decimal | int]]:
    price_factor = pow_int(
        ONE + _decimal(project.annual_price_escalation_pct) / HUNDRED,
        year_number - 1,
    )
    cost_factor = pow_int(
        ONE + _decimal(project.annual_cost_escalation_pct) / HUNDRED,
        year_number - 1,
    )
    fixed_opex = q(
        sum((_decimal(item.fixed_monthly) for item in project.opex), ZERO)
        * cost_factor
        * opex_multiplier
    )
    base_revenue = (
        _decimal(project.full_monthly_revenue)
        * price_factor
        * revenue_multiplier
    )
    monthly_depreciation = q(
        sum(
            (
                _decimal(item.cost)
                / (Decimal(item.life_years) * TWELVE)
                for item in project.capex
                if year_number <= item.life_years
            ),
            ZERO,
        )
    )
    rows: list[dict[str, Decimal | int]] = []

    for index, ramp_pct in enumerate(project.revenue_ramp_pct):
        month = index + 1
        revenue = q(base_revenue * _decimal(ramp_pct) / HUNDRED)
        variable_opex = q(
            sum(
                (
                    revenue * _decimal(item.pct_of_revenue) / HUNDRED
                    for item in project.opex
                ),
                ZERO,
            )
            * cost_factor
            * opex_multiplier
        )
        opex = fixed_opex + variable_opex
        ebitda = revenue - opex
        schedule_index = (year_number - 1) * 12 + index
        loan_row = schedule[schedule_index] if schedule_index < len(schedule) else None
        interest = _decimal(loan_row["interest"]) if loan_row else ZERO
        principal_paid = _decimal(loan_row["principal"]) if loan_row else ZERO
        debt_service = _decimal(loan_row["payment"]) if loan_row else ZERO
        rows.append(
            {
                "month": month,
                "revenue": revenue,
                "opex": opex,
                "ebitda": ebitda,
                "interest": interest,
                "principal": principal_paid,
                "debt_service": debt_service,
                "net_cash": ebitda - debt_service,
                "closing_cash": ZERO,
                "depreciation": monthly_depreciation,
            }
        )
    return rows


def twelve_month_cashflow(project: Any) -> dict[str, Any]:
    with localcontext() as context:
        context.prec = 50
        cost = project_cost(project)
        schedule = amortization(
            cost["bank_loan"],
            _decimal(project.interest_rate_pct),
            project.tenure_months,
            project.moratorium_months,
        )
        rows = _monthly_cashflow(project, schedule)
        closing_cash = q(_decimal(project.opening_cash))
        for row in rows:
            closing_cash += _decimal(row["net_cash"])
            row["closing_cash"] = closing_cash
        total_fields = (
            "revenue",
            "opex",
            "ebitda",
            "interest",
            "principal",
            "debt_service",
            "net_cash",
            "depreciation",
        )
        totals = {
            field: q(sum((_decimal(row[field]) for row in rows), ZERO))
            for field in total_fields
        }
        return {
            "rows": rows,
            "totals": totals,
            "schedule": schedule,
            "cost": cost,
        }


def _dscr_for_year(
    ebitda: Decimal,
    depreciation: Decimal,
    interest: Decimal,
    principal: Decimal,
    tax_rate_pct: Decimal,
) -> dict[str, Decimal | None]:
    pbt = ebitda - depreciation - interest
    tax = q(max(pbt, ZERO) * tax_rate_pct / HUNDRED)
    pat = pbt - tax
    cash_available = pat + depreciation + interest
    debt_service = interest + principal
    return {
        "pbt": pbt,
        "tax": tax,
        "pat": pat,
        "cash_available": cash_available,
        "debt_service": debt_service,
        "dscr": q(cash_available / debt_service) if debt_service else None,
    }


def dscr(project: Any, cashflow: dict[str, Any]) -> dict[str, Decimal | None]:
    with localcontext() as context:
        context.prec = 50
        totals = cashflow["totals"]
        return _dscr_for_year(
            _decimal(totals["ebitda"]),
            _decimal(totals["depreciation"]),
            _decimal(totals["interest"]),
            _decimal(totals["principal"]),
            _decimal(project.tax_rate_pct),
        )


def breakeven_analysis(
    project: Any, cashflow: dict[str, Any]
) -> dict[str, Decimal | int | None]:
    with localcontext() as context:
        context.prec = 50
        totals = cashflow["totals"]
        variable_pct = sum(
            (_decimal(item.pct_of_revenue) for item in project.opex), ZERO
        )
        total_variable_opex = q(
            sum(
                (
                    _decimal(row["revenue"]) * variable_pct / HUNDRED
                    for row in cashflow["rows"]
                ),
                ZERO,
            )
        )
        total_fixed_costs = q(
            _decimal(totals["opex"])
            - total_variable_opex
            + _decimal(totals["depreciation"])
            + _decimal(totals["interest"])
        )
        total_revenue = _decimal(totals["revenue"])
        contribution_margin_ratio = (
            (total_revenue - total_variable_opex) / total_revenue
            if total_revenue > ZERO
            else None
        )
        breakeven_annual_revenue = (
            q(total_fixed_costs / contribution_margin_ratio)
            if contribution_margin_ratio is not None
            and contribution_margin_ratio > ZERO
            else None
        )
        breakeven_capacity_pct = (
            q((breakeven_annual_revenue / total_revenue) * HUNDRED)
            if breakeven_annual_revenue is not None and total_revenue > ZERO
            else None
        )
        payback_month = payback_months(
            _decimal(cashflow["cost"]["total_cost"]),
            [_decimal(row["ebitda"]) for row in cashflow["rows"]],
        )
        return {
            "total_variable_opex": total_variable_opex,
            "total_fixed_costs": total_fixed_costs,
            "contribution_margin_ratio": contribution_margin_ratio,
            "breakeven_annual_revenue": breakeven_annual_revenue,
            "breakeven_capacity_pct": breakeven_capacity_pct,
            "payback_month": payback_month,
        }


def _projection(
    project: Any,
    schedule: list[dict[str, Decimal | int]],
    revenue_multiplier: Decimal = ONE,
    opex_multiplier: Decimal = ONE,
) -> dict[str, Any]:
    years: list[dict[str, Any]] = []
    years_to_project = max(
        project.projection_years,
        (project.tenure_months + 11) // 12,
    )
    for year_number in range(1, years_to_project + 1):
        monthly = _monthly_cashflow(
            project,
            schedule,
            year_number,
            revenue_multiplier,
            opex_multiplier,
        )
        sums = {
            field: q(sum((_decimal(row[field]) for row in monthly), ZERO))
            for field in (
                "revenue",
                "opex",
                "ebitda",
                "interest",
                "principal",
                "debt_service",
                "depreciation",
            )
        }
        year_dscr = _dscr_for_year(
            sums["ebitda"],
            sums["depreciation"],
            sums["interest"],
            sums["principal"],
            _decimal(project.tax_rate_pct),
        )
        years.append({"year": year_number, **sums, **year_dscr})

    loan_years = [year for year in years if year["debt_service"] > ZERO]
    average_dscr = (
        q(sum((year["dscr"] for year in loan_years), ZERO) / len(loan_years))
        if loan_years
        else None
    )
    return {"years": years, "average_dscr_over_loan_life": average_dscr}


def _sensitivity(project: Any) -> dict[str, dict[str, Any]]:
    scenarios: dict[str, dict[str, Any]] = {}
    definitions = (
        ("revenue_down_10_pct", "revenue", Decimal("0.9")),
        ("revenue_down_20_pct", "revenue", Decimal("0.8")),
        ("interest_up_1_pct", "interest", ONE),
        ("opex_up_10_pct", "opex", Decimal("1.1")),
    )
    for name, kind, factor in definitions:
        rate = _decimal(project.interest_rate_pct)
        if kind == "interest":
            rate += factor
        scenario_cost = project_cost(project)
        scenario_schedule = amortization(
            scenario_cost["bank_loan"],
            rate,
            project.tenure_months,
            project.moratorium_months,
        )
        projection = _projection(
            project,
            scenario_schedule,
            revenue_multiplier=factor if kind == "revenue" else ONE,
            opex_multiplier=factor if kind == "opex" else ONE,
        )
        scenarios[name] = projection
    return scenarios


def run(project: Any) -> dict[str, Any]:
    with localcontext() as context:
        context.prec = 50
        cost = project_cost(project)
        schedule = amortization(
            cost["bank_loan"],
            _decimal(project.interest_rate_pct),
            project.tenure_months,
            project.moratorium_months,
        )
        cashflow = twelve_month_cashflow(project)
        result_dscr = dscr(project, cashflow)
        result_breakeven = breakeven_analysis(project, cashflow)
        projection = _projection(project, schedule)
        sensitivity = _sensitivity(project)
        variable_pct = sum(
            (_decimal(item.pct_of_revenue) for item in project.opex), ZERO
        )
        yearly_ratios = [
            year["dscr"]
            for year in projection["years"]
            if year["dscr"] is not None
        ]
        return {
            "cashflow": cashflow,
            "dscr": result_dscr,
            "breakeven": result_breakeven,
            "emi": emi(
                cost["bank_loan"],
                _decimal(project.interest_rate_pct),
                project.tenure_months - project.moratorium_months,
            ),
            "projection": projection,
            "sensitivity": sensitivity,
            "flags": {
                "dscr_below_1_25": any(
                    ratio < DSCR_THRESHOLD for ratio in yearly_ratios
                ),
                "negative_closing_cash": any(
                    _decimal(row["closing_cash"]) < ZERO
                    for row in cashflow["rows"]
                ),
                "variable_cost_pct_at_least_100": variable_pct >= HUNDRED,
            },
        }


def npv(rate_pct: Decimal, flows: list[Decimal]) -> Decimal:
    with localcontext() as context:
        context.prec = 50
        rate = _decimal(rate_pct) / HUNDRED
        if rate <= -ONE:
            raise ValueError("discount rate must be greater than -100 percent")
        return q(
            sum(
                (
                    _decimal(flow) / pow_int(ONE + rate, period)
                    for period, flow in enumerate(flows)
                ),
                ZERO,
            )
        )


def irr(flows: list[Decimal]) -> Decimal:
    with localcontext() as context:
        context.prec = 50
        values = [_decimal(flow) for flow in flows]
        if not any(value < ZERO for value in values) or not any(
            value > ZERO for value in values
        ):
            raise ValueError("cash flows must include at least one sign change")

        low = Decimal("-0.99")
        high = Decimal("10")
        low_value = sum(
            (
                flow / pow_int(ONE + low, period)
                for period, flow in enumerate(values)
            ),
            ZERO,
        )
        high_value = sum(
            (
                flow / pow_int(ONE + high, period)
                for period, flow in enumerate(values)
            ),
            ZERO,
        )
        if low_value == ZERO:
            return q(low * HUNDRED)
        if high_value == ZERO:
            return q(high * HUNDRED)
        if (low_value > ZERO) == (high_value > ZERO):
            raise ValueError("IRR is not bracketed between -99% and 1000%")
        for _ in range(200):
            middle = (low + high) / Decimal("2")
            value = sum(
                (
                    flow / pow_int(ONE + middle, period)
                    for period, flow in enumerate(values)
                ),
                ZERO,
            )
            if (value > ZERO) == (low_value > ZERO):
                low = middle
                low_value = value
            else:
                high = middle
        return q(((low + high) / Decimal("2")) * HUNDRED)


def payback_months(initial: Decimal, monthly_flows: list[Decimal]) -> int | None:
    with localcontext() as context:
        context.prec = 50
        cumulative = ZERO
        target = _decimal(initial)
        for month, flow in enumerate(monthly_flows, start=1):
            cumulative += _decimal(flow)
            if cumulative >= target:
                return month
        return None


