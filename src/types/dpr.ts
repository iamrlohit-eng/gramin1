export type LanguageCode = 'en' | 'kn' | 'hi';

export type DistrictOption = 'Davangere' | 'Harihar' | 'Channagiri' | 'Jagalur';

export type BusinessStage = 'new' | 'existing';

export type AreaType = 'rural' | 'urban';

export type CategoryOption = 'Women' | 'SC/ST' | 'OBC' | 'General';

export interface UserAddress {
  country: string;
  state: string;
  district: string;
  village: string;
  pincode: string;
}

export interface AdvisorRequestPayload {
  user_query: string;
  language: LanguageCode;
  business_stage: BusinessStage;
  district: string;
  area_type: AreaType;
  total_budget: number;
  own_contribution: number;
  category: CategoryOption;
}

export interface DprRequestPayload extends AdvisorRequestPayload {
  country?: string;
  state?: string;
  village?: string;
  pincode?: string;
  loan_required?: number;
}

export interface LocalApplicantPii {
  name?: string;
  phone?: string;
  applicantName?: string;
  applicantPhone?: string;
}

export interface BackendProjectCost {
  capex: string;
  preoperative: string;
  working_capital: string;
  total_cost: string;
  bank_loan: string;
  subsidy_amount: string;
  promoter_margin: string;
}

export interface BackendCashflowRow {
  month: number;
  revenue: string;
  opex: string;
  ebitda: string;
  interest: string;
  principal: string;
  debt_service: string;
  net_cash: string;
  closing_cash: string;
  depreciation: string;
}

export interface BackendCashflowTotals {
  revenue: string;
  opex: string;
  ebitda: string;
  interest: string;
  principal: string;
  debt_service: string;
  net_cash: string;
  depreciation: string;
}

export interface BackendAmortizationRow {
  month: number;
  opening: string;
  interest: string;
  principal: string;
  payment: string;
  closing: string;
}

export interface BackendDSCRResult {
  pbt: string;
  tax: string;
  pat: string;
  cash_available: string;
  debt_service: string;
  dscr: string | null;
}

export interface BackendBreakevenResult {
  total_variable_opex: string;
  total_fixed_costs: string;
  contribution_margin_ratio: string | null;
  breakeven_annual_revenue: string | null;
  breakeven_capacity_pct: string | null;
  payback_month: number | null;
}

export interface BackendProjectionYear {
  year: number;
  revenue: string;
  opex: string;
  ebitda: string;
  interest: string;
  principal: string;
  debt_service: string;
  depreciation: string;
  pbt: string;
  tax: string;
  pat: string;
  cash_available: string;
  dscr: string | null;
}

export interface BackendProjectionResult {
  years: BackendProjectionYear[];
  average_dscr_over_loan_life: string | null;
}

export interface BackendFlagsResult {
  dscr_below_1_25: boolean;
  negative_closing_cash: boolean;
  variable_cost_pct_at_least_100: boolean;
}

export interface BackendRunResponse {
  cashflow: {
    rows: BackendCashflowRow[];
    totals: BackendCashflowTotals;
    schedule: BackendAmortizationRow[];
    cost: BackendProjectCost;
  };
  dscr: BackendDSCRResult;
  breakeven: BackendBreakevenResult;
  emi: string;
  projection: BackendProjectionResult;
  sensitivity: Record<string, BackendProjectionResult>;
  flags: BackendFlagsResult;
}

export interface BackendCapexAsset {
  asset_name: string;
  cost: number | string;
  life_years: number;
}

export interface BackendExtractedProfile {
  business_type: string;
  sector?: string;
  district?: string;
  language?: LanguageCode;
  business_stage?: BusinessStage;
  area_type?: AreaType;
  category?: CategoryOption;
  capex_items?: BackendCapexAsset[];
  preoperative?: number | string;
  working_capital?: number | string;
  full_monthly_revenue?: number | string;
  opex_items?:
    | { fixed_monthly?: number | string; pct_of_revenue?: number | string }
    | Array<{ fixed_monthly?: number | string; pct_of_revenue?: number | string }>;
  revenue_ramp_pct?: Array<number | string>;
  local_market_insight?: string;
  _provider?: string;
  _model?: string;
}

export interface BackendSchemeMatch {
  scheme_name: string;
  tier: string;
  subsidy_pct: string;
  loan_pct: string;
  promoter_margin_pct: string;
  requested_margin_pct: string;
  min_required_margin_pct: string;
  margin_adjusted_to_scheme_minimum: boolean;
  subsidy_amount: string;
  bank_loan_amount: string;
  promoter_margin_amount: string;
  interest_rate_pct: string;
  tenure_months: number;
  moratorium_months: number;
  rationale: string;
}

export interface BackendAuditSeal {
  audit_id: string;
  sha256_fingerprint: string;
  canonical_payload?: string;
  verify_url: string;
  qr_image_data_uri: string;
  timestamp_utc?: string;
  timestamp?: string;
  district: string;
  business_type: string;
  total_cost?: string;
  subsidy_amount?: string;
  bank_loan?: string;
  dscr?: string;
  scheme_name?: string;
  audit_status: string;
}

export interface BackendAuditCouncil {
  status: string;
  mode: string;
  failover_reason?: string;
  auditors?: Record<
    string,
    {
      model: string;
      verdict: string;
      summary: string;
      checks?: string[];
    }
  >;
}

export interface DPRGenerateResponse {
  extracted_profile: BackendExtractedProfile;
  scheme_match: BackendSchemeMatch;
  financial_analysis: BackendRunResponse;
  advisory_summary: string;
  audit_council: BackendAuditCouncil;
  audit_seal: BackendAuditSeal;
  pdf_url: string;
  history_meta?: {
    sequence_number: number;
    previous_audit_id: string | null;
    created_at: string;
  };
}

export interface MonthlyCashFlowPoint {
  month: string;
  monthIndex: number;
  revenue: number;
  expenses: number;
  netCashFlow: number;
  cumulativeProfit: number;
}

export interface CostBreakdownItem {
  item: string;
  type: 'CapEx' | 'Working Capital';
  amount: number;
}

export type YojanaCode =
  | 'PMEGP'
  | 'UDYOGINI'
  | 'PM_MUDRA'
  | 'PM_VISHWAKARMA'
  | 'PMFME'
  | 'LAKHPATI_DIDI';

export interface GovtYojanaInfo {
  code: YojanaCode;
  badge: string;
  scope: 'Central' | 'State';
  stateFocus?: string;
  name: { en: string; kn: string; hi: string };
  ministry: { en: string; kn: string; hi: string };
  subsidyOrBenefit: { en: string; kn: string; hi: string };
  maxLoanLimit: string;
  interestRate: string;
  eligibilitySummary: { en: string; kn: string; hi: string };
  portalUrl: string;
}

export interface PrivateLoanInfo {
  code: string;
  lenderName: string;
  badge: string;
  lenderType: 'Private Bank' | 'Small Finance Bank' | 'NBFC / Microfinance';
  productName: { en: string; kn: string; hi: string };
  interestRate: string;
  loanAmountRange: string;
  tenureRange: string;
  collateralPolicy: { en: string; kn: string; hi: string };
  bestFor: { en: string; kn: string; hi: string };
  portalUrl: string;
}

export interface LiveSchemeUpdate {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  category: 'govt_yojana' | 'private_loan';
  isOfficial?: boolean;
}

export interface SchemesFeedResponse {
  fetchedAt: string;
  fingerprint: string;
  liveUpdates: LiveSchemeUpdate[];
  sourcesChecked: string[];
}

export interface SchemeMatch {
  schemeName: string;
  schemeCode: YojanaCode;
  subsidyPercentage: number;
  subsidyAmount: number;
  netLoanRequired: number;
  interestRateAnnual: number;
  tenureMonths: number;
  eligibilityNote: string;
}

export interface AuditSeal {
  audit_id: string;
  sha256_fingerprint: string;
  timestamp: string;
  district: string;
  business_type: string;
  total_budget: number;
  subsidy_amount: number;
  net_loan_required: number;
  dscr: number;
  matched_scheme: string;
  audit_status: string;
  verify_url: string;
  qr_image_data_uri: string;
}

export interface DprReport {
  id: string;
  createdAt: string;
  businessTitle: string;
  sector: string;
  district: string;
  address?: UserAddress;
  category: CategoryOption;
  language: LanguageCode;
  userQuery: string;
  capex: number;
  workingCapital: number;
  totalProjectCost: number;
  ownContribution?: number;
  businessStage?: BusinessStage;
  areaType?: AreaType;
  expectedMonthlyRevenue: number;
  expectedMonthlyExpenses: number;
  expectedMonthlyProfit: number;
  safeMonthlyEmi: number;
  dscr?: number;
  breakEvenMonths: number;
  schemeMatch: SchemeMatch;
  eligibleYojanas?: GovtYojanaInfo[];
  auditSeal?: AuditSeal;
  costBreakdown: CostBreakdownItem[];
  monthlyCashFlow: MonthlyCashFlowPoint[];
  advisorySummary: {
    en: string;
    kn: string;
    hi: string;
  };
  localMarketInsight: {
    en: string;
    kn: string;
    hi: string;
  };
}

export interface AuthSession {
  userId: string;
  role: 'guest' | 'csc_operator';
  authMethod: 'guest' | 'google' | 'mobile_otp' | 'email';
  identifier: string;
  operatorName?: string;
  operatorPhone?: string;
  operatorEmail?: string;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  exp: number;
}

export interface LoginRecordItem {
  id: string;
  user_id: string;
  auth_method: 'guest' | 'google' | 'mobile_otp' | 'email';
  identifier: string;
  role: 'guest' | 'csc_operator';
  user_agent: string;
  logged_in_at: string;
}

export interface ReportHistoryItem {
  id: string;
  sequence_number: number;
  user_id: string;
  user_identifier: string;
  auth_method: 'guest' | 'google' | 'mobile_otp' | 'email';
  audit_id: string;
  business_type: string;
  user_query: string;
  district: string;
  scheme_name: string;
  total_cost: string;
  subsidy_amount: string;
  bank_loan: string;
  dscr: string | null;
  pdf_url: string;
  pdf_download_count: number;
  previous_audit_id: string | null;
  created_at: string;
}

export interface UserGenerationSummary {
  user_id: string;
  user_identifier: string;
  auth_method: 'guest' | 'google' | 'mobile_otp' | 'email';
  role: 'guest' | 'csc_operator';
  total_generated: number;
  total_pdf_downloads: number;
  first_generated_at: string;
  latest_generated_at: string;
  terms_accepted: boolean;
  terms_accepted_at: string | null;
  recent_reports: Array<{
    sequence_number: number;
    audit_id: string;
    business_type: string;
    district: string;
    total_cost: string;
    pdf_url: string;
    pdf_download_count: number;
    created_at: string;
  }>;
}

export interface ReportHistoryResponse {
  myHistory: ReportHistoryItem[];
  myTotalGenerated: number;
  myTotalDownloads: number;
  previousReport: ReportHistoryItem | null;
  latestReport: ReportHistoryItem | null;
  allUsersTracker: UserGenerationSummary[];
  totalPlatformReports: number;
  totalTrackedUsers: number;
}

