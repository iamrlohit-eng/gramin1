# Financial & Maths Logic (Backend Reference)

Source of truth: `finance_engine.py`. This document describes exactly what that module computes, so backend, QA and bank-facing reports stay consistent. If the code and this file disagree, fix the file or the code immediately.

---

## 1. Determinism rules

These are mandatory for every financial function.

1. **No floats in money maths.** Use `decimal.Decimal` only. Inputs arriving as JSON numbers must be converted via `Decimal(str(value))`, never `Decimal(float)`.
2. **Single rounding rule:** `ROUND_HALF_UP` to 2 decimal places (paise), via `q(x)`.
3. **Context precision:** `getcontext().prec = 50`.
4. **Integer powers are computed by repeated multiplication** (`pow_int`), not `**` with non-integers, so results are exact and reproducible across platforms.
5. **No randomness, no clock, no I/O** inside the engine. Same inputs always give identical outputs.
6. **Round at fixed points only** (listed per formula below). Never round intermediate values elsewhere.

---

## 2. Notation

| Symbol | Meaning |
|---|---|
| `P` | Loan principal (bank term loan) |
| `R` | Annual interest rate in percent (e.g. `10.5`) |
| `r` | Monthly rate as a fraction = `R / 1200` |
| `n` | Number of months |
| `M` | Moratorium months (interest-only) |
| `q(x)` | Round `x` to 2 decimals, half-up |

---

## 3. EMI

```
EMI = P · r · (1+r)^n / ((1+r)^n − 1)
```

- `(1+r)^n` is computed with `pow_int` (n must be an integer).
- Result is rounded once: `q(EMI)`.
- If `R == 0`: `EMI = q(P / n)`.
- If `n <= 0`: raise `ValueError`.

**Test vector:** `P = 1,000,000`, `R = 12`, `n = 60` gives `EMI = 22,244.45`.

---

## 4. Amortization schedule

Function: `amortization(principal, annual_rate_pct, months, moratorium_months)`

- Opening balance starts at `q(P)`.
- `repay_months = months − M`.
- `EMI` is computed on the **opening loan amount over `repay_months`** (not over the full tenure).

For each month `m = 1..months`:

| Step | Moratorium (`m <= M`) | Repayment (`m > M`) |
|---|---|---|
| `interest` | `q(opening · r)` | `q(opening · r)` |
| `principal` | `0` | `EMI − interest` |
| `payment` | `interest` | `principal + interest` |
| `closing` | `opening` | `opening − principal` |

**Final-instalment fix:** in the last month (`m == months`), or whenever `principal > opening`, set `principal = opening`. This guarantees the closing balance is exactly `0.00` and the sum of principal equals the loan amount.

**Invariants (must always hold):**
- `schedule[-1].closing == 0.00`
- `sum(principal) == q(P)`
- `payment == principal + interest` for every row

> Note: `months` is the **total** tenure including the moratorium.

---

## 5. Project cost & means of finance

Function: `project_cost(project)`

```
CapEx          = q( Σ capex_item.cost )
Total cost     = CapEx + q(pre-operative) + q(working-capital margin)
Bank loan      = q( Total cost × loan_pct_of_cost / 100 )
Government subsidy = q( Total cost × subsidy_pct_of_cost / 100 )
Promoter margin= Total cost − Bank loan − Government subsidy
```

- `loan_pct_of_cost + subsidy_pct_of_cost` must not exceed 100%.
- Interest during construction (IDC) is **not** modelled. The loan is assumed drawn in full at the start of operations.
- `loan_pct_of_cost` is a percent (`75`, not `0.75`).

---

## 6. Depreciation

Straight-line, nil salvage value, per CapEx item:

```
monthly_depreciation = q( Σ ( cost_i / (life_years_i × 12) ) )
```

The sum is taken at full precision and rounded once. The same monthly figure applies to each of the 12 months.
Depreciation in annual projections is included only through the asset's useful
life; it is zero in subsequent years.

---

## 7. Revenue and OpEx

For month `m` (1..12):

```
Revenue_m   = q( full_monthly_revenue × ramp_pct_m / 100 )
OpEx_fixed  = q( Σ item.monthly )
OpEx_var_m  = q( Σ ( Revenue_m × item.pct_of_revenue / 100 ) )
OpEx_m      = OpEx_fixed + OpEx_var_m
EBITDA_m    = Revenue_m − OpEx_m
```

- `revenue_ramp_pct` must contain **exactly 12** values (utilisation percent per month). The engine asserts this.
- An OpEx item may have a fixed part, a variable part, or both.
- The 12-month cash-flow calculation has no inflation or escalation.
- Multi-year projections use `projection_years` (default `7`), extending it
  when necessary to cover the full loan tenure; they repeat the
  12 monthly utilization values in `revenue_ramp_pct` in each year, and apply
  annual escalation compounded from year 1:

```
Revenue[y,m] = q(full_monthly_revenue
                 × (1 + annual_price_escalation_pct / 100)^(y-1)
                 × revenue_ramp_pct[m] / 100)
Fixed OpEx[y,m] = q(Σ fixed_monthly
                    × (1 + annual_cost_escalation_pct / 100)^(y-1))
Variable OpEx[y,m] = q(Revenue[y,m] × Σ pct_of_revenue / 100
                       × (1 + annual_cost_escalation_pct / 100)^(y-1))
```

- Both escalation rates default to zero and must be greater than `-100`.
- Annual revenue, OpEx, EBITDA, interest, principal, debt service, and
  depreciation are the `q(Σ monthly values)` totals for that year.
- Annual PBT is EBITDA minus depreciation and interest; tax is
  `q(max(PBT, 0) × tax_rate_pct / 100)`. There is no loss carry-forward.
- Annual DSCR follows section 9. Years without debt service have DSCR `null`.
  Average DSCR over loan life is the arithmetic mean of rounded annual DSCRs
  for projected years with debt service (including a partial final loan year
  as one annual observation).

---

## 8. 12-month cash flow

Function: `twelve_month_cashflow(project)`

For each month, using the loan schedule row for the same month:

```
Debt service_m = payment_m        (interest + principal)
Net cash_m     = EBITDA_m − Debt service_m
Closing cash_m = Closing cash_(m−1) + Net cash_m      (starts at q(opening_cash))
```

Totals are `q(Σ monthly values)` for: revenue, opex, ebitda, interest, principal, debt_service, net_cash, depreciation.

- Net cash is **pre-tax**. Tax is handled in the DSCR calculation (section 9).
- Negative closing cash in any month signals a liquidity gap (working-capital need) and should be flagged in reports.

---

## 9. DSCR

Function: `dscr(project, cashflow)`. Computed over the 12-month window.

```
PBT            = EBITDA_total − Depreciation_total − Interest_total
Tax            = q( max(PBT, 0) × tax_rate_pct / 100 )
PAT            = PBT − Tax
Cash available = PAT + Depreciation_total + Interest_total
Debt service   = Interest_total + Principal_total
DSCR           = Cash available / Debt service     (rounded to 2 dp, half-up)
```

- Tax is charged only when `PBT > 0`. No loss carry-forward.
- If `Debt service == 0`, DSCR is `None` and must be displayed as "-" or "N/A".
- Typical bank benchmark: **1.25 to 1.50 minimum**. Anything below 1.25 should be flagged as weak in the report.

---

## 10. Investment metrics

| Function | Logic |
|---|---|
| `npv(rate_pct, flows)` | `q( Σ flow_t / (1+rate)^t )`, `t = 0..N`, `rate = rate_pct/100` |
| `irr(flows)` | Bisection between `−0.99` and `10` (i.e. −99% to 1000%), **fixed 200 iterations**. Returns percent rounded to 2 dp |
| `payback_months(initial, monthly_flows)` | First month where cumulative flow `>= initial`; `None` if never |
| `breakeven_analysis(project, cashflow)` | Fixed costs including depreciation and interest divided by the contribution-margin ratio; also reports capacity percentage and EBITDA payback month |

Break-even variable OpEx is calculated from monthly revenue and the sum of
`pct_of_revenue`. Fixed costs are total OpEx less that variable OpEx, plus
depreciation and interest. The contribution-margin ratio is `(revenue -
variable OpEx) / revenue`; break-even revenue and capacity are `None` when
revenue or the contribution-margin ratio cannot produce a positive result.

**IRR caveats:**
- Flows need at least one sign change (negative then positive), otherwise the result is meaningless.
- With multiple sign changes, bisection returns one root, not necessarily the only one.
- An IRR with no root bracketed by the stated bounds raises `ValueError`.
- Test vector: `irr([-100, 110]) == 10.00`.

---

## 11. Output contract

`run(project)` returns:

```
{
  "cashflow": {
      "rows":     [ {month, revenue, opex, ebitda, interest, principal,
                     debt_service, net_cash, closing_cash, depreciation} x12 ],
      "totals":   { revenue, opex, ebitda, interest, principal,
                    debt_service, net_cash, depreciation },
      "schedule": [ {month, opening, interest, principal, payment, closing} xN ],
      "cost":     { capex, preoperative, working_capital,
                    total_cost, bank_loan, subsidy_amount, promoter_margin }
  },
  "dscr": { pbt, tax, pat, cash_available, debt_service, dscr },
  "breakeven": { total_variable_opex, total_fixed_costs,
                 contribution_margin_ratio, breakeven_annual_revenue,
                 breakeven_capacity_pct, payback_month },
  "emi":  EMI on the loan over (tenure − moratorium) months,
  "projection": {
      "years": [ {year, revenue, opex, ebitda, interest, principal,
                  debt_service, depreciation, pbt, tax, pat,
                  cash_available, dscr} ],
      "average_dscr_over_loan_life": 0
  },
  "sensitivity": {
      "revenue_down_10_pct": { "years": [], "average_dscr_over_loan_life": 0 },
      "revenue_down_20_pct": { "years": [], "average_dscr_over_loan_life": 0 },
      "interest_up_1_pct": { "years": [], "average_dscr_over_loan_life": 0 },
      "opex_up_10_pct": { "years": [], "average_dscr_over_loan_life": 0 }
  },
  "flags": {
      "dscr_below_1_25": false,
      "negative_closing_cash": false,
      "variable_cost_pct_at_least_100": false
  }
}
```

All monetary values are `Decimal`. **Serialize to JSON as strings** (e.g. `"6300000.00"`) to avoid float conversion in transit. `dscr_below_1_25` is true if any projected year with debt service has DSCR below 1.25; the cash flag checks the unchanged 12-month cash-flow window; the variable-cost flag checks the sum of all `pct_of_revenue` inputs.

The sensitivity cases recalculate the entire yearly projection: revenue cases
scale base revenue by 0.90 and 0.80, `interest_up_1_pct` adds one percentage
point to the annual rate, and `opex_up_10_pct` scales both fixed and variable
operating costs by 1.10.

---

## 12. Input validation (backend must enforce)

| Field | Rule |
|---|---|
| Money amounts | `>= 0`, finite, converted via `Decimal(str(x))` |
| `loan_pct_of_cost` | `0 to 100` |
| `interest_rate_pct` | `>= 0` (typically `5 to 25`) |
| `tenure_months` | integer `> 0` |
| `moratorium_months` | integer, `0 <= M < tenure_months` |
| `revenue_ramp_pct` | exactly 12 values, each `0 to 100` |
| `capex.life_years` | integer `> 0` |
| `pct_of_revenue` (sum across items) | warn if total variable cost `>= 100` |
| `tax_rate_pct` | `0 to 100` |
| `projection_years` | integer `> 0`, defaults to `7` |
| Annual price/cost escalation percentages | finite and greater than `-100` |

---

## 13. Golden test cases

Add these to the automated test suite. Any change to the maths that alters them must be deliberate and reviewed.

| Case | Expected |
|---|---|
| `emi(1000000, 12, 60)` | `22244.45` |
| Amortization of the above | last `closing == 0.00`, `Σ principal == 1000000.00` |
| `irr([-100, 110])` | `10.00` |
| Sample project in `example.py` | total cost `8,400,000.00`, loan `6,300,000.00`, EMI `111,782.42`, 12-month DSCR `3.17` |

---

## 14. Known limitations (current version)

- The detailed cash-flow rows cover the **first 12 months**; the annual
  projection covers at least `projection_years` and extends through loan
  maturity for average loan-life DSCR.
- No interest during construction (IDC), no phased loan disbursement.
- No working-capital loan or cash-credit limit; working capital is promoter-funded margin only.
- No inflation in the unchanged 12-month cash-flow function; the multi-year
  projection supports annual price and operating-cost escalation.
- Depreciation is straight-line only (no WDV / Income Tax Act block rates).
- Tax is a flat rate on 12-month PBT, with no loss carry-forward, MAT or deferred tax.
- Sensitivity analysis reports full yearly DSCRs and average loan-life DSCR
  for revenue −10%, revenue −20%, interest +1 percentage point, and OpEx +10%.

---

## 15. Change policy

1. Any formula change requires updating this file and the golden tests in the same commit.
2. Never replace `Decimal` with `float` for convenience.
3. Rounding points are part of the contract. Moving a `q()` call can change paise-level output and bank-submitted figures.
