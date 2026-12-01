# Archived Draft: Financial & Mathematical Logic

This document defines the deterministic financial calculations used by the backend financial calculator and DPR PDF generator.

The system must produce reproducible results: for the same inputs, assumptions, dates, and model version, every output must be identical. All monetary values must use decimal arithmetic, not binary floating point.

## 1. Conventions

### 1.1 Time periods

- The operating model uses monthly periods.
- Month `t` is represented as `1, 2, 3, ..., 12` for the first projection year.
- Annual values are the sum of the relevant 12 monthly values.
- A financial year may be calendar-year based or company-specific; the selected convention must be stored in the model metadata.

### 1.2 Monetary precision

Use `Decimal` for all currency, tax, interest-rate, and ratio calculations.

Recommended precision:

| Item | Precision |
|---|---:|
| Currency values | 2 decimal places |
| Unit price / unit cost | 2 to 4 decimal places |
| Interest rate | 4 to 6 decimal places |
| Ratios such as DSCR | 2 decimal places |
| Percentages | 2 decimal places |

Rounding rule:

```text
ROUND_HALF_UP
```

Round only for presentation and final stored outputs. Intermediate calculations should retain sufficient precision.

### 1.3 Sign convention

- Revenue, cash inflows, equity, and loan drawdowns are positive.
- Costs, CapEx, taxes, debt repayment, and cash outflows are positive magnitudes but subtracted in cash-flow formulas.
- Depreciation reduces accounting profit but is added back for cash-flow and DSCR calculations.

## 2. Input model

The backend should accept a structured assumptions object similar to the following:

```json
{
  "project": {
    "name": "Example Manufacturing Project",
    "currency": "INR",
    "model_version": "1.0.0",
    "start_date": "2026-04-01",
    "projection_months": 12
  },
  "capex": [
    {
      "asset_name": "Machinery",
      "cost": 1000000,
      "installation_cost": 50000,
      "useful_life_months": 120,
      "depreciation_method": "straight_line",
      "residual_value": 0,
      "purchase_month": 1
    }
  ],
  "revenue": [
    {
      "product": "Product A",
      "monthly_volume": 1000,
      "unit_price": 500,
      "monthly_growth_rate": 0.01
    }
  ],
  "opex": {
    "fixed_monthly": 150000,
    "variable_cost_per_unit": 250,
    "other_monthly": 25000
  },
  "working_capital": {
    "receivable_days": 30,
    "inventory_days": 30,
    "payable_days": 30
  },
  "loan": {
    "principal": 2000000,
    "annual_interest_rate": 0.11,
    "tenure_months": 60,
    "moratorium_months": 0
  },
  "tax": {
    "rate": 0.25,
    "loss_carry_forward_enabled": true
  },
  "cash_policy": {
    "opening_cash": 500000,
    "minimum_cash_balance": 200000
  }
}
```

## 3. CapEx logic

CapEx means capital expenditure: expenditure on long-lived assets such as machinery, civil works, equipment, furniture, software, or installation.

### 3.1 Total project cost

For each CapEx item:

```text
Item CapEx = Asset Cost + Installation Cost + Other Capitalized Cost
```

Total CapEx:

```text
Total CapEx = Sum(Item CapEx)
```

### 3.2 CapEx timing

CapEx is assigned to the month in which the asset is purchased or commissioned.

```text
CapEx[t] = Sum(CapEx items scheduled in month t)
```

CapEx is a cash outflow in the month of purchase, but it is not immediately expensed in the profit and loss statement.

### 3.3 Depreciation

Depreciation converts CapEx into a periodic non-cash expense.

#### Straight-line method

```text
Monthly Depreciation =
    (Asset Cost + Installation Cost - Residual Value)
    / Useful Life in Months
```

Annual depreciation:

```text
Annual Depreciation = Monthly Depreciation × 12
```

#### Written-down value method

For asset `a`:

```text
Opening WDV[t] = Closing WDV[t-1]
Closing WDV[t] = Opening WDV[t] × (1 - Depreciation Rate)
Depreciation[t] = Opening WDV[t] × Depreciation Rate
```

The depreciation rate must be clearly defined as annual or monthly. If annual:

```text
Monthly Depreciation Rate = 1 - (1 - Annual Rate)^(1/12)
```

### 3.4 Depreciation schedule

For each asset, the backend must store:

```text
Asset Name
Purchase Month
Capitalized Cost
Useful Life
Depreciation Method
Monthly Depreciation
Accumulated Depreciation
Closing WDV
```

Total depreciation for month `t`:

```text
Depreciation[t] = Sum(Depreciation of all assets active in month t)
```

## 4. Revenue logic

Revenue is calculated from sales volume and selling price.

```text
Revenue[t] = Sum(Volume[p, t] × Price[p, t])
```

For growth-based projections:

```text
Volume[p, t] = Volume[p, t-1] × (1 + Monthly Growth Rate)
```

or, from a base month:

```text
Volume[p, t] = Base Volume[p] × (1 + Monthly Growth Rate)^(t - 1)
```

Capacity constraint:

```text
Volume[p, t] = min(Projected Volume[p, t], Available Capacity[p, t])
```

Capacity utilization:

```text
Capacity Utilization[t] = Total Production Volume[t] / Installed Capacity[t]
```

## 5. OpEx logic

OpEx means operating expenditure: recurring costs required to operate the business.

```text
Total OpEx[t] =
    Fixed OpEx[t]
    + Variable OpEx[t]
    + Other Operating Expenses[t]
```

### 5.1 Fixed OpEx

Fixed OpEx does not vary directly with production volume.

Examples:

- Salaries and wages
- Rent
- Administrative expenses
- Insurance
- Software subscriptions
- Maintenance retainer
- Marketing retainer

```text
Fixed OpEx[t] = Sum(Fixed Cost Item[i, t])
```

With inflation:

```text
Fixed Cost Item[i, t] =
    Base Fixed Cost[i] × (1 + Monthly Inflation Rate)^(t - 1)
```

### 5.2 Variable OpEx

Variable OpEx varies with production or sales volume.

```text
Variable OpEx[t] = Sum(Volume[p, t] × Variable Cost per Unit[p])
```

Examples:

- Raw material
- Power and fuel
- Packaging
- Freight and logistics
- Sales commission
- Direct labour, if volume-linked

### 5.3 Cost of goods sold

For a simple manufacturing or trading model:

```text
COGS[t] = Sum(Volume[p, t] × Direct Cost per Unit[p])
```

Gross profit:

```text
Gross Profit[t] = Revenue[t] - COGS[t]
```

Gross margin:

```text
Gross Margin[t] = Gross Profit[t] / Revenue[t]
```

If `Revenue[t] = 0`, gross margin must be `0`, not an error.

## 6. Profit and loss logic

The monthly profit and loss statement follows this order:

```text
Revenue
- COGS
= Gross Profit

- Fixed OpEx
- Variable OpEx
- Other Operating Expenses
= EBITDA

- Depreciation
- Amortization
= EBIT

- Interest Expense
+ Other Income
- Other Expense
= Profit Before Tax

- Income Tax
= Profit After Tax
```

### 6.1 EBITDA

```text
EBITDA[t] =
    Revenue[t]
    - COGS[t]
    - Fixed OpEx[t]
    - Variable OpEx[t]
    - Other Operating Expenses[t]
```

### 6.2 EBIT

```text
EBIT[t] = EBITDA[t] - Depreciation[t] - Amortization[t]
```

### 6.3 Profit before tax

```text
PBT[t] = EBIT[t] - Interest Expense[t] + Other Income[t] - Other Expense[t]
```

### 6.4 Tax

Basic tax calculation:

```text
Taxable Income[t] = max(0, PBT[t] - Loss Carry Forward[t-1])
Tax[t] = Taxable Income[t] × Tax Rate
```

Updated loss carry-forward:

```text
If PBT[t] < 0:
    Loss Carry Forward[t] = Loss Carry Forward[t-1] + abs(PBT[t])
Else:
    Loss Carry Forward[t] =
        max(0, Loss Carry Forward[t-1] - Taxable Income[t])
```

The backend must support jurisdiction-specific tax rules, minimum alternate tax, surcharge, cess, and carried-forward losses where applicable.

### 6.5 Profit after tax

```text
PAT[t] = PBT[t] - Tax[t]
```

## 7. Working-capital logic

Working capital represents cash locked up in receivables and inventory, net of supplier credit.

```text
Net Working Capital =
    Accounts Receivable
    + Inventory
    - Accounts Payable
```

### 7.1 Receivables

```text
Accounts Receivable[t] =
    Revenue[t] × Receivable Days / 30
```

More accurate daily-accrual version:

```text
Accounts Receivable[t] =
    Sum(Uncollected Revenue from prior months)
```

Cash collected from customers:

```text
Collections[t] =
    Revenue[t - Receivable Lag] × Collection Rate
```

### 7.2 Inventory

```text
Inventory[t] =
    Monthly COGS[t] × Inventory Days / 30
```

Change in inventory:

```text
Change in Inventory[t] =
    Inventory[t] - Inventory[t-1]
```

An increase in inventory is a cash outflow.

### 7.3 Payables

```text
Accounts Payable[t] =
    Monthly Purchases[t] × Payable Days / 30
```

Cash paid to suppliers:

```text
Supplier Payments[t] =
    Purchases[t - Payable Lag] × Payment Rate
```

### 7.4 Working-capital movement

```text
Change in Net Working Capital[t] =
    Net Working Capital[t] - Net Working Capital[t-1]
```

Cash-flow impact:

```text
Working Capital Cash Flow[t] =
    - Change in Net Working Capital[t]
```

If working capital increases, cash flow decreases.

## 8. EMI and loan amortization

For an amortizing term loan with monthly payments:

```text
P = Loan Principal
r = Annual Interest Rate / 12
n = Loan Tenure in Months
```

### 8.1 EMI formula

```text
EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)
```

This is the standard reducing-balance EMI formula. [16][17][19]

If the annual interest rate is zero:

```text
EMI = P / n
```

### 8.2 Monthly amortization

For each month `m`:

```text
Interest[m] = Opening Loan Balance[m] × r
Principal[m] = EMI - Interest[m]
Closing Loan Balance[m] = Opening Loan Balance[m] - Principal[m]
```

The EMI schedule must show, for every month:

```text
Month
Opening Balance
EMI
Interest
Principal Repayment
Closing Balance
Cumulative Interest
Cumulative Principal
```

The standard amortization logic is: monthly interest equals outstanding balance multiplied by monthly rate; principal equals EMI minus interest; and the new balance equals the prior balance minus principal repaid. [17][23]

### 8.3 Moratorium period

During a moratorium or grace period, the backend must support one of the following modes:

| Mode | Interest treatment | Principal treatment |
|---|---|---|
| Interest-only moratorium | Interest accrues and is paid monthly | No principal repayment |
| Compounded moratorium | Interest accrues and is added to principal | No principal repayment |
| Full moratorium | No EMI | No principal repayment |

For interest-only moratorium:

```text
EMI[m] = Interest[m]
Principal[m] = 0
Closing Balance[m] = Opening Balance[m]
```

For compounded moratorium:

```text
Interest[m] = Opening Balance[m] × r
Closing Balance[m] = Opening Balance[m] + Interest[m]
Principal[m] = 0
```

After moratorium, the remaining balance and remaining tenure must be used to recalculate the EMI if the original EMI was based on a different repayment period.

### 8.4 Annual debt service

```text
Annual Debt Service =
    Sum(EMI[m] for months 1 to 12)

Annual Interest =
    Sum(Interest[m] for months 1 to 12)

Annual Principal Repayment =
    Annual Debt Service - Annual Interest
```

## 9. Cash-flow logic

The 12-month cash-flow statement must distinguish accounting profit from actual cash movement.

### 9.1 Operating cash flow

```text
Operating Cash Flow[t] =
    PAT[t]
    + Depreciation[t]
    + Amortization[t]
    + Other Non-Cash Charges[t]
    - Change in Net Working Capital[t]
```

### 9.2 Investing cash flow

```text
Investing Cash Flow[t] =
    - CapEx[t]
    - Other Capital Expenditure[t]
```

### 9.3 Financing cash flow

```text
Financing Cash Flow[t] =
    Equity Infusion[t]
    + New Debt Drawdown[t]
    - Debt Repayment[t]
    - Interest Payment[t]
    - Dividend Payment[t]
```

For an EMI-based loan:

```text
Debt Repayment[t] = Principal[m]
Interest Payment[t] = Interest[m]
```

### 9.4 Net cash flow

```text
Net Cash Flow[t] =
    Operating Cash Flow[t]
    + Investing Cash Flow[t]
    + Financing Cash Flow[t]
```

### 9.5 Closing cash balance

```text
Opening Cash[t] = Closing Cash[t-1]

Closing Cash[t] =
    Opening Cash[t]
    + Net Cash Flow[t]
```

For month 1:

```text
Opening Cash = Opening Cash Balance from Input
```

### 9.6 Funding gap

```text
Funding Gap[t] =
    max(0, Minimum Cash Balance - Closing Cash[t])
```

If `Funding Gap[t] > 0`, the model must flag the month as underfunded unless additional equity, debt, or working-capital support is introduced.

## 10. DSCR logic

DSCR means Debt Service Coverage Ratio. It measures the project’s ability to service term-loan obligations.

For bank-style project appraisal:

```text
DSCR[t] =
    (PAT[t]
    + Depreciation[t]
    + Other Non-Cash Charges[t]
    + Interest on Term Loan[t])
    /
    (Interest on Term Loan[t]
    + Principal Repayment[t])
```

This is the common project-finance formula: PAT, depreciation, and other non-cash charges are added back, while term-loan interest is also added back because it is included in the denominator as debt service. [18][21][27]

### 10.1 Annual DSCR

For each projection year:

```text
Cash Available for Debt Service =
    PAT
    + Depreciation
    + Other Non-Cash Charges
    + Interest on Term Loan

Total Debt Service =
    Interest on Term Loan
    + Principal Repayment

DSCR =
    Cash Available for Debt Service / Total Debt Service
```

### 10.2 EMI-based DSCR

For a standard EMI loan:

```text
Total Debt Service = Sum of Annual EMIs
```

Because each EMI already includes both interest and principal.

### 10.3 Zero debt-service rule

If there is no principal repayment and no term-loan interest in a period:

```text
DSCR = 0
```

Do not divide by zero. The backend must explicitly mark the period as `NO_DEBT_SERVICE`.

### 10.4 DSCR interpretation

| DSCR | Interpretation |
|---:|---|
| Below 1.00 | Cash available is insufficient to cover debt service |
| 1.00 | Cash available exactly covers debt service |
| Above 1.00 | Cash available exceeds debt-service obligation |
| 1.20 to 1.50 | Often considered a minimum comfort zone, subject to lender policy |
| Above 1.50 | Generally stronger repayment cushion, subject to project risk |

The applicable threshold must be configurable because banks, sectors, and loan structures differ.

### 10.5 Required DSCR outputs

The backend must return:

```text
Annual DSCR
Minimum Annual DSCR
Average DSCR
DSCR by Year
Cash Available for Debt Service
Total Debt Service
Interest on Term Loan
Principal Repayment
DSCR Status: PASS / WARN / FAIL
```

## 11. Break-even logic

### 11.1 Contribution per unit

```text
Contribution per Unit =
    Selling Price per Unit
    - Variable Cost per Unit
```

### 11.2 Break-even volume

```text
Break-Even Volume =
    Fixed Costs / Contribution per Unit
```

### 11.3 Break-even revenue

```text
Break-Even Revenue =
    Break-Even Volume × Selling Price per Unit
```

### 11.4 Margin of safety

```text
Margin of Safety =
    (Actual or Projected Sales - Break-Even Sales)
    / Actual or Projected Sales
```

If contribution per unit is zero or negative, break-even volume is undefined. The backend must return an explicit validation error or `NOT_FEASIBLE`.

## 12. Financial ratios

### 12.1 Debt-equity ratio

```text
Debt-Equity Ratio =
    Total Debt / Total Equity
```

### 12.2 Interest coverage ratio

```text
Interest Coverage Ratio =
    EBIT / Interest Expense
```

If interest expense is zero, return `NO_INTEREST_EXPENSE`.

### 12.3 EBITDA margin

```text
EBITDA Margin =
    EBITDA / Revenue
```

### 12.4 Net profit margin

```text
Net Profit Margin =
    PAT / Revenue
```

### 12.5 Return on capital employed

```text
ROCE =
    EBIT / Capital Employed
```

where:

```text
Capital Employed =
    Total Debt + Total Equity
```

## 13. NPV and IRR

These are optional but useful for project appraisal.

### 13.1 Net present value

```text
NPV = Sum(Cash Flow[t] / (1 + Discount Rate)^t)
```

where `t = 0` is the initial investment period.

### 13.2 Internal rate of return

IRR is the discount rate at which:

```text
NPV = 0
```

The backend should calculate IRR using a numerical root-finding method, such as Newton-Raphson or bisection, and must handle non-convergence explicitly.

## 14. Calculation order

The backend must calculate in this exact order:

1. Validate all inputs.
2. Build CapEx schedule.
3. Calculate depreciation schedule.
4. Calculate monthly revenue.
5. Calculate COGS and variable OpEx.
6. Calculate fixed OpEx and other operating expenses.
7. Calculate EBITDA, EBIT, PBT, tax, and PAT.
8. Build loan drawdown and EMI amortization schedule.
9. Calculate interest expense and principal repayment.
10. Calculate working-capital balances and movements.
11. Calculate operating, investing, and financing cash flows.
12. Calculate opening and closing cash balances.
13. Calculate annual DSCR.
14. Calculate financial ratios and break-even.
15. Generate audit-trail records.
16. Render the DPR PDF.

## 15. Validation rules

The backend must reject or flag the following:

- Negative loan principal
- Negative or zero loan tenure
- Interest rate below zero
- Tax rate outside the range `0` to `1`
- Depreciation life less than or equal to zero
- Negative CapEx
- Negative revenue volume
- Negative unit price
- Negative variable cost
- Negative fixed OpEx
- Missing opening cash balance
- Closing cash below minimum cash balance
- DSCR below configured threshold
- Negative contribution per unit
- Revenue equal to zero when margin ratios are requested

## 16. Audit trail

Every calculated value must be traceable.

For each output, store:

```json
{
  "field": "dscr_year_1",
  "value": 1.72,
  "formula": "(PAT + Depreciation + Interest on Term Loan) / (Interest on Term Loan + Principal Repayment)",
  "inputs": {
    "pat": 1200000,
    "depreciation": 300000,
    "interest_on_term_loan": 200000,
    "principal_repayment": 800000
  },
  "model_version": "1.0.0",
  "calculated_at": "2026-12-01T15:27:00+05:30"
}
```

## 17. Backend output contract

The calculation engine should return JSON with at least the following sections:

```json
{
  "metadata": {
    "currency": "INR",
    "model_version": "1.0.0",
    "projection_months": 12,
    "generated_at": "2026-12-01T15:27:00+05:30"
  },
  "capex": {
    "total_capex": 0,
    "monthly_schedule": [],
    "depreciation_schedule": []
  },
  "profit_and_loss": {
    "monthly": [],
    "annual": []
  },
  "loan": {
    "emi": 0,
    "amortization_schedule": [],
    "annual_debt_service": 0
  },
  "cash_flow": {
    "monthly": [],
    "annual": [],
    "funding_gap": []
  },
  "dscr": {
    "annual": [],
    "minimum_dscr": 0,
    "average_dscr": 0,
    "status": "PASS"
  },
  "ratios": {
    "debt_equity_ratio": 0,
    "interest_coverage_ratio": 0,
    "ebitda_margin": 0,
    "net_profit_margin": 0
  },
  "audit_trail": []
}
```

## 18. PDF generation boundary

The PDF generator must not calculate financial values.

Its responsibility is limited to:

- Receiving calculated JSON from the financial engine.
- Rendering tables, charts, and narrative sections.
- Applying page numbering, headers, footers, and branding.
- Producing the final DPR PDF.

Recommended stack:

```text
Financial Engine: Python + Decimal + Pydantic
Template Engine: Jinja2
PDF Generator: WeasyPrint
Alternative PDF Generator: fpdf2
```

WeasyPrint is appropriate for styled, paginated HTML/CSS-based DPR PDFs; fpdf2 is suitable for simpler, code-controlled PDF generation. [5][3]

## 19. Mandatory DPR outputs

The generated DPR PDF must include:

1. Cover page
2. Executive summary
3. Project cost and means of finance
4. CapEx schedule
5. Depreciation schedule
6. Revenue assumptions
7. Operating-cost assumptions
8. Projected profit and loss statement
9. 12-month cash-flow statement
10. Loan repayment and EMI schedule
11. DSCR schedule
12. Break-even analysis
13. Financial ratios
14. Sensitivity analysis
15. Assumptions register
16. Annexures and calculation audit trail