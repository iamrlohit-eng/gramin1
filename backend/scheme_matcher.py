"""Rule-based Indian government scheme matcher and Project adapter."""

from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP, localcontext
from typing import Any

from models import AdvisorRequest, CapexItem, OpexItem, Project

CENT = Decimal("0.01")
ZERO = Decimal("0")
HUNDRED = Decimal("100")

PMEGP_MAX_PROJECT_COST = Decimal("5000000")
PMMY_SHISHU_LIMIT = Decimal("50000")
PMMY_KISHORE_LIMIT = Decimal("500000")
PMMY_TARUN_LIMIT = Decimal("1000000")
PMMY_TARUN_PLUS_LIMIT = Decimal("2000000")
UDYOGINI_MAX_PROJECT_COST = Decimal("300000")


def _q(value: Decimal) -> Decimal:
    with localcontext() as context:
        context.prec = 50
        return value.quantize(CENT, rounding=ROUND_HALF_UP)


def _dec(value: Any, default: str = "0") -> Decimal:
    if value is None:
        return Decimal(default)
    try:
        parsed = Decimal(str(value))
        return parsed if parsed.is_finite() else Decimal(default)
    except Exception:
        return Decimal(default)


def _pmmy_tier(budget: Decimal) -> str:
    if budget <= PMMY_SHISHU_LIMIT:
        return "Shishu"
    if budget <= PMMY_KISHORE_LIMIT:
        return "Kishore"
    if budget <= PMMY_TARUN_LIMIT:
        return "Tarun"
    return "Tarun Plus"


def _match_scheme(advisor_req: AdvisorRequest) -> dict[str, Any]:
    budget = advisor_req.total_budget
    stage = advisor_req.business_stage
    area = advisor_req.area_type
    category = advisor_req.category
    query_lower = advisor_req.user_query.lower()

    special_category = category in ("Women", "SC/ST", "OBC")
    min_margin_pct = Decimal("5") if special_category else Decimal("10")

    if stage == "new" and budget <= PMEGP_MAX_PROJECT_COST:
        if area == "rural" and special_category:
            subsidy_pct = Decimal("35")
        elif area == "rural" and category == "General":
            subsidy_pct = Decimal("25")
        elif area == "urban" and special_category:
            subsidy_pct = Decimal("25")
        else:
            subsidy_pct = Decimal("15")

        scheme_name = "PMEGP (Prime Minister's Employment Generation Programme)"
        tier = f"{area.capitalize()} - {category}"
        rationale = (
            f"New enterprise within Rs. 50L ceiling; eligible for {subsidy_pct}% "
            f"KVIC margin money subsidy under {area} {category} category."
        )
        interest_rate_pct = Decimal("11.00")
        tenure_months = 60
        moratorium_months = 6

        if category == "Women" and budget <= UDYOGINI_MAX_PROJECT_COST:
            udyogini_pct = (
                Decimal("50")
                if ("sc/st" in query_lower or "sc " in query_lower or "st " in query_lower)
                else Decimal("30")
            )
            if udyogini_pct > subsidy_pct:
                scheme_name = "Karnataka Udyogini Scheme (KSWDC)"
                tier = "Women Micro Enterprise (<= Rs. 3L)"
                subsidy_pct = udyogini_pct
                min_margin_pct = Decimal("5")
                interest_rate_pct = Decimal("10.00")
                tenure_months = 48
                moratorium_months = 3
                rationale = (
                    f"Women-led micro unit <= Rs. 3L in {area} area qualifies for "
                    f"{subsidy_pct}% Karnataka Udyogini subsidy (higher than urban PMEGP)."
                )
    elif category == "Women" and budget <= UDYOGINI_MAX_PROJECT_COST:
        subsidy_pct = (
            Decimal("50")
            if ("sc/st" in query_lower or "sc " in query_lower or "st " in query_lower)
            else Decimal("30")
        )
        scheme_name = "Karnataka Udyogini Scheme (KSWDC)"
        tier = "Women Micro Enterprise (<= Rs. 3L)"
        min_margin_pct = Decimal("5")
        interest_rate_pct = Decimal("10.00")
        tenure_months = 48
        moratorium_months = 3
        rationale = (
            f"Women entrepreneur within Rs. 3L ceiling qualifies for {subsidy_pct}% "
            f"Karnataka Udyogini capital subsidy."
        )
    elif budget <= PMMY_TARUN_PLUS_LIMIT:
        tier = _pmmy_tier(budget)
        scheme_name = f"PM Mudra Yojana (PMMY) - {tier}"
        subsidy_pct = ZERO
        interest_rate_pct = Decimal("10.50") if tier in ("Shishu", "Kishore") else Decimal("11.25")
        tenure_months = 36 if tier == "Shishu" else 60
        moratorium_months = 3 if tier in ("Shishu", "Kishore") else 6
        rationale = (
            f"{stage.capitalize()} unit within Rs. 20L Mudra ceiling matched to "
            f"PMMY {tier} collateral-free loan tier (0% direct capital subsidy)."
        )
    else:
        scheme_name = "MSME Term Loan / CGTMSE Collateral-Free Guarantee"
        tier = "Standard MSME"
        subsidy_pct = ZERO
        interest_rate_pct = Decimal("11.50")
        tenure_months = 60
        moratorium_months = 6
        rationale = (
            "Project exceeds PMMY Rs. 20L and/or is an existing expansion above "
            "new-unit PMEGP scope; structured under CGTMSE-backed MSME term loan."
        )

    return {
        "scheme_name": scheme_name,
        "tier": tier,
        "subsidy_pct": subsidy_pct,
        "min_promoter_margin_pct": min_margin_pct,
        "interest_rate_pct": interest_rate_pct,
        "tenure_months": tenure_months,
        "moratorium_months": moratorium_months,
        "rationale": rationale,
    }


def _build_reconciled_assets(
    extracted: dict[str, Any], target_budget: Decimal
) -> tuple[list[CapexItem], Decimal, Decimal]:
    """Build CapEx, preoperative, and working capital summing exactly to target_budget."""
    raw_capex = extracted.get("capex_items") or []
    capex_items: list[CapexItem] = []

    for idx, item in enumerate(raw_capex, start=1):
        if not isinstance(item, dict):
            continue
        name = str(item.get("asset_name") or f"Equipment {idx}").strip() or f"Equipment {idx}"
        cost = _q(max(_dec(item.get("cost"), "0"), ZERO))
        life_raw = item.get("life_years", 7)
        try:
            life_years = max(int(life_raw), 1)
        except (TypeError, ValueError):
            life_years = 7
        if cost > ZERO:
            capex_items.append(
                CapexItem(asset_name=name, cost=cost, life_years=life_years)
            )

    if not capex_items:
        default_capex = _q(target_budget * Decimal("0.75"))
        capex_items = [
            CapexItem(
                asset_name="Plant, Machinery & Setup",
                cost=default_capex,
                life_years=7,
            )
        ]

    working_capital = _q(max(_dec(extracted.get("working_capital"), "0"), ZERO))
    preoperative = _q(max(_dec(extracted.get("preoperative"), "0"), ZERO))

    raw_capex_sum = sum((item.cost for item in capex_items), ZERO)
    raw_total = raw_capex_sum + working_capital + preoperative

    if raw_total <= ZERO:
        scaled_capex = _q(target_budget * Decimal("0.75"))
        capex_items[0] = CapexItem(
            asset_name=capex_items[0].asset_name,
            cost=scaled_capex,
            life_years=capex_items[0].life_years,
        )
        working_capital = target_budget - scaled_capex
        preoperative = ZERO
        return capex_items, preoperative, working_capital

    if raw_total != target_budget:
        scale = target_budget / raw_total
        scaled_capex: list[CapexItem] = []
        for item in capex_items:
            scaled_cost = _q(item.cost * scale)
            if scaled_cost > ZERO:
                scaled_capex.append(
                    CapexItem(
                        asset_name=item.asset_name,
                        cost=scaled_cost,
                        life_years=item.life_years,
                    )
                )
        if not scaled_capex:
            scaled_capex = [
                CapexItem(
                    asset_name=capex_items[0].asset_name,
                    cost=target_budget,
                    life_years=capex_items[0].life_years,
                )
            ]
        capex_items = scaled_capex
        preoperative = _q(preoperative * scale)
        capex_sum = sum((item.cost for item in capex_items), ZERO)
        working_capital = target_budget - capex_sum - preoperative
        if working_capital < ZERO:
            working_capital = ZERO
            remainder = target_budget - preoperative
            if remainder < ZERO:
                preoperative = ZERO
                remainder = target_budget
            diff = remainder - capex_sum
            largest_idx = max(
                range(len(capex_items)), key=lambda i: capex_items[i].cost
            )
            adjusted_cost = capex_items[largest_idx].cost + diff
            if adjusted_cost < ZERO:
                adjusted_cost = remainder
                capex_items = [
                    CapexItem(
                        asset_name=capex_items[largest_idx].asset_name,
                        cost=adjusted_cost,
                        life_years=capex_items[largest_idx].life_years,
                    )
                ]
            else:
                capex_items[largest_idx] = CapexItem(
                    asset_name=capex_items[largest_idx].asset_name,
                    cost=adjusted_cost,
                    life_years=capex_items[largest_idx].life_years,
                )

    return capex_items, preoperative, working_capital


def _build_ramp(raw_ramp: Any) -> list[Decimal]:
    default_ramp = [
        Decimal("55"),
        Decimal("60"),
        Decimal("65"),
        Decimal("70"),
        Decimal("75"),
        Decimal("80"),
        Decimal("85"),
        Decimal("90"),
        Decimal("95"),
        Decimal("100"),
        Decimal("100"),
        Decimal("100"),
    ]
    if not isinstance(raw_ramp, list) or len(raw_ramp) != 12:
        return default_ramp
    parsed: list[Decimal] = []
    for val in raw_ramp:
        d = _q(_dec(val, "75"))
        d = min(max(d, ZERO), HUNDRED)
        parsed.append(d)
    return parsed


def _build_opex(raw_opex: Any) -> list[OpexItem]:
    items: list[OpexItem] = []
    if isinstance(raw_opex, dict):
        raw_opex = [raw_opex]
    if isinstance(raw_opex, list):
        for entry in raw_opex:
            if not isinstance(entry, dict):
                continue
            fixed = _q(max(_dec(entry.get("fixed_monthly"), "0"), ZERO))
            pct = _q(max(_dec(entry.get("pct_of_revenue"), "0"), ZERO))
            if fixed > ZERO or pct > ZERO:
                items.append(OpexItem(fixed_monthly=fixed, pct_of_revenue=pct))
    if not items:
        items.append(
            OpexItem(fixed_monthly=Decimal("10000.00"), pct_of_revenue=Decimal("55.00"))
        )
    return items


def evaluate_scheme_and_structure(
    advisor_req: AdvisorRequest, extracted_unit_economics: dict[str, Any]
) -> tuple[dict[str, Any], Project]:
    """Match government scheme rules and construct a deterministic Project model."""
    with localcontext() as context:
        context.prec = 50
        scheme = _match_scheme(advisor_req)

        total_budget = _q(advisor_req.total_budget)
        own_contribution = _q(advisor_req.own_contribution)
        subsidy_pct: Decimal = scheme["subsidy_pct"]
        min_margin_pct: Decimal = scheme["min_promoter_margin_pct"]

        requested_margin_pct = _q((own_contribution / total_budget) * HUNDRED)
        effective_margin_pct = max(requested_margin_pct, min_margin_pct)

        if subsidy_pct + effective_margin_pct > HUNDRED:
            effective_margin_pct = HUNDRED - subsidy_pct
            loan_pct_of_cost = ZERO
        else:
            loan_pct_of_cost = HUNDRED - subsidy_pct - effective_margin_pct

        capex_items, preoperative, working_capital = _build_reconciled_assets(
            extracted_unit_economics, total_budget
        )

        full_monthly_revenue = _q(
            max(
                _dec(extracted_unit_economics.get("full_monthly_revenue"), "0"),
                ZERO,
            )
        )
        if full_monthly_revenue <= ZERO:
            full_monthly_revenue = _q(total_budget * Decimal("0.22"))

        opex_items = _build_opex(extracted_unit_economics.get("opex_items"))
        ramp = _build_ramp(extracted_unit_economics.get("revenue_ramp_pct"))

        tenure_months = int(
            extracted_unit_economics.get("tenure_months") or scheme["tenure_months"]
        )
        tenure_months = max(tenure_months, 12)
        moratorium_months = int(
            extracted_unit_economics.get("moratorium_months")
            if extracted_unit_economics.get("moratorium_months") is not None
            else scheme["moratorium_months"]
        )
        moratorium_months = min(max(moratorium_months, 0), tenure_months - 1)

        interest_rate_pct = _q(
            max(
                _dec(
                    extracted_unit_economics.get("interest_rate_pct"),
                    str(scheme["interest_rate_pct"]),
                ),
                ZERO,
            )
        )
        tax_rate_pct = _q(
            min(
                max(_dec(extracted_unit_economics.get("tax_rate_pct"), "15"), ZERO),
                HUNDRED,
            )
        )

        project = Project(
            capex=capex_items,
            preoperative=preoperative,
            working_capital=working_capital,
            loan_pct_of_cost=loan_pct_of_cost,
            subsidy_pct_of_cost=subsidy_pct,
            interest_rate_pct=interest_rate_pct,
            tenure_months=tenure_months,
            moratorium_months=moratorium_months,
            full_monthly_revenue=full_monthly_revenue,
            revenue_ramp_pct=ramp,
            opex=opex_items,
            tax_rate_pct=tax_rate_pct,
            opening_cash=working_capital if working_capital > ZERO else own_contribution,
            projection_years=5,
            annual_price_escalation_pct=Decimal("3.00"),
            annual_cost_escalation_pct=Decimal("3.00"),
        )

        subsidy_amount = _q(total_budget * subsidy_pct / HUNDRED)
        loan_amount = _q(total_budget * loan_pct_of_cost / HUNDRED)
        margin_amount = total_budget - loan_amount - subsidy_amount

        scheme_summary = {
            "scheme_name": scheme["scheme_name"],
            "tier": scheme["tier"],
            "subsidy_pct": subsidy_pct,
            "loan_pct": loan_pct_of_cost,
            "promoter_margin_pct": effective_margin_pct,
            "requested_margin_pct": requested_margin_pct,
            "min_required_margin_pct": min_margin_pct,
            "margin_adjusted_to_scheme_minimum": requested_margin_pct < min_margin_pct,
            "subsidy_amount": subsidy_amount,
            "bank_loan_amount": loan_amount,
            "promoter_margin_amount": margin_amount,
            "interest_rate_pct": interest_rate_pct,
            "tenure_months": tenure_months,
            "moratorium_months": moratorium_months,
            "rationale": scheme["rationale"],
        }

        return scheme_summary, project
