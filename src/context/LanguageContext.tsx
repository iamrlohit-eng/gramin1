import React, { createContext, useContext, useEffect, useState } from 'react';
import { LanguageCode } from '../types/dpr';

interface TranslationDictionary {
  brandName: string;
  navHome: string;
  navAdvisor: string;
  navYojanas: string;
  navLogin: string;
  navSampleReport: string;
  ctaStartPlan: string;

  // Landing page
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageCaption: string;
  trustHeading: string;
  trustMudra: string;
  trustPmegp: string;
  trustUdyogini: string;
  stepsSectionTitle: string;
  stepsSectionSubtitle: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  impactTitle: string;
  impactSubtitle: string;
  impactStat1Value: string;
  impactStat1Label: string;
  impactStat2Value: string;
  impactStat2Label: string;
  impactStat3Value: string;
  impactStat3Label: string;
  tabVoiceTitle: string;
  tabVoiceSub: string;
  tabSubsidyTitle: string;
  tabSubsidySub: string;
  tabCashflowTitle: string;
  tabCashflowSub: string;
  tabExportTitle: string;
  tabExportSub: string;
  tabCashflowDesc: string;
  tabExportDesc: string;
  footerPrivacyNote: string;
  footerTagline: string;

  // Login page
  loginTitle: string;
  loginSubtitle: string;
  guestSectionTitle: string;
  guestSectionDesc: string;
  guestButton: string;
  operatorDivider: string;
  operatorTitle: string;
  operatorDesc: string;
  googleSignInBtn: string;
  gmailSectionLabel: string;
  gmailPlaceholder: string;
  passwordPlaceholder: string;
  signInBtn: string;
  createAccountBtn: string;
  switchToSignup: string;
  switchToSignin: string;
  cscSavedReportsTitle: string;
  cscOpenReport: string;
  authRequiredNotice: string;
  signOutBtn: string;

  // Advisor page
  advisorTitle: string;
  advisorSubtitle: string;
  listenGuideBtn: string;
  stopGuideBtn: string;
  guideVoiceScript: string;
  ideaLabel: string;
  ideaPlaceholder: string;
  voiceStartBtn: string;
  voiceStopBtn: string;
  voiceListeningText: string;
  voiceUnsupported: string;
  quickIdeasLabel: string;
  businessStageLabel: string;
  stageNewBtn: string;
  stageExistingBtn: string;
  districtLabel: string;
  addressSectionLabel: string;
  countryLabel: string;
  stateLabel: string;
  districtInputLabel: string;
  districtPlaceholder: string;
  villageLabel: string;
  villagePlaceholder: string;
  pincodeLabel: string;
  pincodePlaceholder: string;
  pincodeInvalidError: string;
  customTalukLabel: string;
  customTalukPlaceholder: string;
  areaTypeLabel: string;
  areaRuralBtn: string;
  areaUrbanBtn: string;
  budgetLabel: string;
  customBudgetLabel: string;
  customBudgetPlaceholder: string;
  ownContributionLabel: string;
  ownCashLabel: string;
  loanNeededLabel: string;
  categoryLabel: string;
  catWomen: string;
  catScSt: string;
  catObc: string;
  catGeneral: string;
  recentYojanasTitle: string;
  recentYojanasSubtitle: string;
  yojanaLimitLabel: string;
  yojanaInterestLabel: string;
  yojanaVisitPortal: string;
  yojanaHubTitle: string;
  yojanaHubSubtitle: string;
  yojanaTabAll: string;
  yojanaTabGovt: string;
  yojanaTabPrivate: string;
  yojanaRefreshBtn: string;
  yojanaRefreshingBtn: string;
  yojanaNewAlertTitle: string;
  yojanaNewBadge: string;
  yojanaLiveFeedTitle: string;
  yojanaLiveFeedSub: string;
  yojanaPrivateSectionTitle: string;
  yojanaPrivateSectionSub: string;
  yojanaOpenAdvisorBtn: string;
  piiTitle: string;
  piiPrivacyBadge: string;
  piiPrivacyDesc: string;
  applicantNameLabel: string;
  applicantNamePlaceholder: string;
  applicantPhoneLabel: string;
  applicantPhonePlaceholder: string;
  resetFormBtn: string;
  generateBtn: string;
  generatingBtn: string;
  ideaRequiredError: string;
  budgetInvalidError: string;

  // Report page
  reportHeaderLabel: string;
  verifiedBadge: string;
  applicantDetailsLabel: string;
  guestApplicantFallback: string;
  generatedOnLabel: string;
  districtTagLabel: string;
  addressTagLabel: string;
  categoryTagLabel: string;
  eligibleYojanasReportTitle: string;
  eligibleYojanasReportSub: string;
  kpiTotalCost: string;
  kpiCostSplit: string;
  kpiMonthlyProfit: string;
  kpiSafeEmi: string;
  kpiEmiNote: string;
  kpiBreakEven: string;
  monthsUnit: string;
  chartTitle: string;
  chartSubtitle: string;
  chartLegendRevenue: string;
  chartLegendExpense: string;
  chartLegendProfit: string;
  schemeTitle: string;
  schemeSubsidyRate: string;
  schemeSubsidyAmount: string;
  schemeNetLoan: string;
  schemeInterestTenure: string;
  advisoryTitle: string;
  marketInsightTitle: string;
  costTableTitle: string;
  costItemCol: string;
  costTypeCol: string;
  costAmountCol: string;
  downloadPdfBtn: string;
  downloadingPdfBtn: string;
  shareWhatsappBtn: string;
  createAnotherBtn: string;
  noReportTitle: string;
  noReportDesc: string;
  goToAdvisorBtn: string;
  auditSealTitle: string;
  auditSealIdLabel: string;
  auditSealStatusLabel: string;
  auditSealDscrLabel: string;
  auditSealShaLabel: string;
  auditSealScanHint: string;
  auditSealVerifyBtn: string;
  navHistory: string;
  termsConsentLabelPrefix: string;
  termsLinkText: string;
  privacyLinkText: string;
  termsConsentLabelSuffix: string;
  termsRequiredError: string;
  termsGateTitle: string;
  termsGateSubtitle: string;
  termsGateBullet1: string;
  termsGateBullet2: string;
  termsGateBullet3: string;
  termsGateAgreeBtn: string;
  termsAcceptedBadge: string;
  historyTitle: string;
  historySubtitle: string;
  historyTotalLabel: string;
  historyDownloadsLabel: string;
  historyBeforeLabel: string;
  historyAfterLabel: string;
  historyBeforeAfterTitle: string;
  historyTimelineTitle: string;
  historyLoginLogsTitle: string;
  historyLoginLogsEmpty: string;
  historyEmptyTitle: string;
  historyEmptyDesc: string;
  historyOpenReportBtn: string;
  historyDownloadPdfBtn: string;
  historyViewAllBtn: string;
  chatbotTitle: string;
  chatbotSubtitle: string;
  chatbotOpenBtn: string;
  chatbotPlaceholder: string;
  chatbotGreeting: string;
  chatbotEmailBtn: string;
  chatbotQuick1: string;
  chatbotQuick2: string;
  chatbotQuick3: string;
  chatbotQuick4: string;
}

const translations: Record<LanguageCode, TranslationDictionary> = {
  en: {
    brandName: 'GraminArtha AI',
    navHome: 'Overview',
    navAdvisor: 'Loan Advisor',
    navYojanas: 'Yojanas & Loans',
    navLogin: 'Sign In',
    navSampleReport: 'Sample Report',
    ctaStartPlan: 'Start Free Loan Plan',

    heroEyebrow: 'Rural Micro-Enterprise Financial Readiness',
    heroHeadline: 'Turn Your Business Skill Into a Bank-Ready Loan Report in 2 Minutes',
    heroSubheadline:
      'Speak or type your small business idea in Kannada, Hindi, or English. Get district-level cost estimates, government subsidy matching, and a clean PDF report ready for bank managers.',
    heroPrimaryCta: 'Start Free Loan Plan',
    heroSecondaryCta: 'View Sample Report',
    heroImageCaption: 'Built for rural artisans, dairy farmers, tailors, and village shopkeepers across India.',
    trustHeading: 'Aligned with Major Rural Credit & Subsidy Schemes',
    trustMudra: 'PM Mudra Yojana (Shishu & Kishor)',
    trustPmegp: 'PMEGP Rural Subsidy (25% – 35%)',
    trustUdyogini: 'Karnataka Udyogini Women Scheme',
    stepsSectionTitle: 'Three Simple Steps to a Bankable Project Report',
    stepsSectionSubtitle: 'Designed for zero paperwork confusion—whether you apply directly or through a Gram One / CSC centre.',
    step1Title: '1. Speak or Type Your Idea',
    step1Desc: 'Use your voice in Kannada, Hindi, or English, choose your taluk or district, and pick your starting budget.',
    step2Title: '2. Get Local Market & Subsidy Match',
    step2Desc: 'Receive realistic equipment costs, monthly profit projections, safe EMI limits, and eligible government subsidies.',
    step3Title: '3. Download Bank-Ready DPR PDF',
    step3Desc: 'Print or share your structured financial report directly with your nearest rural bank branch or via WhatsApp.',
    impactTitle: 'Clear Financial Numbers Banks Trust',
    impactSubtitle: 'Every report calculates capital expenditure, working capital, monthly cash flow, and repayment safety margin automatically.',
    impactStat1Value: '2 Min',
    impactStat1Label: 'From voice idea to structured loan report',
    impactStat2Value: '100%',
    impactStat2Label: 'Applicant name & phone kept strictly on your device',
    impactStat3Value: '35%',
    impactStat3Label: 'Maximum eligible subsidy mapped automatically',
    tabVoiceTitle: 'Voice Input',
    tabVoiceSub: 'EN, ಕನ್ನಡ, हिंदी',
    tabSubsidyTitle: 'Subsidies',
    tabSubsidySub: 'Mudra, PMEGP, Udyogini',
    tabCashflowTitle: 'Cash Flow',
    tabCashflowSub: '12-month break-even',
    tabExportTitle: 'Bank PDF',
    tabExportSub: 'Print & WhatsApp',
    tabCashflowDesc: 'See monthly revenue, operating costs, safe EMI limits, and the exact month your micro-enterprise turns profitable.',
    tabExportDesc: 'Export a clean, bank-manager-ready Detailed Project Report PDF or share your loan summary directly via WhatsApp.',
    footerPrivacyNote: 'Privacy Guarantee: Personal names and phone numbers stay in your browser session and are never transmitted externally.',
    footerTagline: 'GraminArtha AI · Hyper-Local Micro-Enterprise Advisory',

    loginTitle: 'Access Your Loan Plan Workspace',
    loginSubtitle: 'Start immediately without creating an account, or sign in as a Gram One / CSC operator.',
    guestSectionTitle: 'Rural Entrepreneur — Instant Access',
    guestSectionDesc: 'No password or registration needed. Begin creating your bank-ready loan report in under two minutes.',
    guestButton: 'Continue as Rural Entrepreneur (Instant Guest Access)',
    operatorDivider: 'Or sign in for CSC / Gram One Centres',
    operatorTitle: 'CSC / Gram One Operator Portal',
    operatorDesc: 'Save and manage multiple village applicants across sessions.',
    googleSignInBtn: 'Sign in with Google',
    gmailSectionLabel: 'Sign in with Gmail / Email',
    gmailPlaceholder: 'name@gmail.com',
    passwordPlaceholder: 'Password (min 6 characters)',
    signInBtn: 'Sign In',
    createAccountBtn: 'Create Account',
    switchToSignup: 'New CSC operator? Create an account with Gmail',
    switchToSignin: 'Already have a Gmail account? Sign in',
    cscSavedReportsTitle: 'Recent Applicant Reports on This Device',
    cscOpenReport: 'Open Report',
    authRequiredNotice: 'Sign in or choose Instant Guest Access below to use the Loan Advisor and view full reports.',
    signOutBtn: 'Sign Out',

    advisorTitle: 'Tell Us About Your Business Idea',
    advisorSubtitle: 'Tap the microphone to speak in your language, or select your local options below.',
    listenGuideBtn: 'Listen to Guide',
    stopGuideBtn: 'Stop Audio',
    guideVoiceScript:
      'Welcome to GraminArtha AI Loan Advisor. First, tap Speak Your Idea or select a quick example to describe your business. Next, choose whether it is a new or existing business, pick your district and rural or town area, set your starting budget and cash in hand, and select your subsidy category. Your name and phone number stay strictly on your device for the PDF only.',
    ideaLabel: 'What business do you want to start or expand?',
    ideaPlaceholder: 'Example: Tailoring and blouse stitching unit with 2 electric sewing machines in Davangere...',
    voiceStartBtn: 'Speak Your Idea',
    voiceStopBtn: 'Stop Listening',
    voiceListeningText: 'Listening... speak clearly now',
    voiceUnsupported: 'Voice input is not supported in this browser. Please type your idea above.',
    quickIdeasLabel: 'Quick examples:',
    businessStageLabel: 'Business Stage',
    stageNewBtn: 'New Business (Start from Scratch)',
    stageExistingBtn: 'Expand Existing Business',
    districtLabel: 'Select District / Taluk',
    addressSectionLabel: 'Your Address (Country, State, District & Village Pincode)',
    countryLabel: '1. Country',
    stateLabel: '2. State',
    districtInputLabel: '3. District',
    districtPlaceholder: 'Enter or select district',
    villageLabel: '4. Village / Town',
    villagePlaceholder: 'e.g. Honnali / Anagodu',
    pincodeLabel: 'Village Pincode (6 digits)',
    pincodePlaceholder: 'e.g. 577001',
    pincodeInvalidError: 'Please enter a valid 6-digit village pincode.',
    customTalukLabel: 'Or enter custom Taluk / Village',
    customTalukPlaceholder: 'e.g. Honnali / Nyamathi',
    areaTypeLabel: 'Area Type (Subsidy Eligibility)',
    areaRuralBtn: 'Rural / Village (Up to 35% Subsidy)',
    areaUrbanBtn: 'Town / Urban Area (Up to 25% Subsidy)',
    budgetLabel: 'Starting Budget (Total Project Cost)',
    customBudgetLabel: 'Or enter custom amount (₹)',
    customBudgetPlaceholder: 'e.g. 120000',
    ownContributionLabel: 'Own Contribution / Cash in Hand',
    ownCashLabel: 'Own Cash',
    loanNeededLabel: 'Estimated Bank Loan Needed',
    categoryLabel: 'Applicant Category (For Subsidy Calculation)',
    catWomen: 'Women',
    catScSt: 'SC / ST',
    catObc: 'OBC',
    catGeneral: 'General',
    recentYojanasTitle: 'Recent Govt Yojanas Matching Your Profile',
    recentYojanasSubtitle: 'Active Central & State credit/subsidy schemes automatically shortlisted for your business, state, and category.',
    yojanaLimitLabel: 'Loan / Grant Limit',
    yojanaInterestLabel: 'Interest Rate',
    yojanaVisitPortal: 'Official Portal',
    yojanaHubTitle: 'Live Govt Yojanas & Private Business Loans',
    yojanaHubSubtitle: 'Fetches current Central & State subsidy yojanas and private bank / NBFC micro-enterprise loans, with automatic refresh alerts whenever a new yojana update appears.',
    yojanaTabAll: 'All Schemes & Loans',
    yojanaTabGovt: 'Govt Yojanas',
    yojanaTabPrivate: 'Private & Bank Loans',
    yojanaRefreshBtn: 'Refresh Now',
    yojanaRefreshingBtn: 'Checking Live Updates...',
    yojanaNewAlertTitle: 'New yojana or loan update detected and refreshed!',
    yojanaNewBadge: 'NEW',
    yojanaLiveFeedTitle: 'Current Yojana & Loan Announcements (Live Fetch)',
    yojanaLiveFeedSub: 'Fetched fresh from official PIB & Indian MSME credit feeds. Auto-checks every 45 seconds for newly announced yojanas.',
    yojanaPrivateSectionTitle: 'Private Bank, Small Finance & NBFC Micro-Enterprise Loans',
    yojanaPrivateSectionSub: 'Compare interest rates, loan limits, and collateral-free options from private lenders alongside government subsidy schemes.',
    yojanaOpenAdvisorBtn: 'Prepare Loan DPR',
    piiTitle: 'Applicant Name & Phone (For PDF Only)',
    piiPrivacyBadge: 'Device-Only Privacy',
    piiPrivacyDesc: 'Stays on your device—never sent to external servers. Added locally when printing your final PDF.',
    applicantNameLabel: 'Applicant Full Name (Optional)',
    applicantNamePlaceholder: 'e.g. Lakshmamma K.',
    applicantPhoneLabel: 'Mobile Number (Optional)',
    applicantPhonePlaceholder: 'e.g. 98450 12345',
    resetFormBtn: 'Reset Form',
    generateBtn: 'Prepare Bank-Ready Report',
    generatingBtn: 'Preparing Your Bankable Report...',
    ideaRequiredError: 'Please speak or type a short description of your business idea.',
    budgetInvalidError: 'Please enter a valid starting budget of at least ₹10,000.',

    reportHeaderLabel: 'Detailed Project Report (DPR)',
    verifiedBadge: 'Verified Bankable Report',
    applicantDetailsLabel: 'Prepared For',
    guestApplicantFallback: 'Rural Micro-Entrepreneur',
    generatedOnLabel: 'Report Date',
    districtTagLabel: 'Location',
    addressTagLabel: 'Address',
    categoryTagLabel: 'Category',
    eligibleYojanasReportTitle: 'Recent Government Yojanas Applicable to Your Business',
    eligibleYojanasReportSub: 'Additional Central & State schemes (2024–26) you can mention when applying at your local bank or CSC centre.',
    kpiTotalCost: 'Total Project Cost',
    kpiCostSplit: 'CapEx + Working Capital',
    kpiMonthlyProfit: 'Expected Monthly Profit',
    kpiSafeEmi: 'Safe Monthly EMI',
    kpiEmiNote: '36-month repayment estimate',
    kpiBreakEven: 'Break-Even Timeline',
    monthsUnit: 'Months',
    chartTitle: '12-Month Projected Cash Flow & Break-Even',
    chartSubtitle: 'Monthly revenue, operating expenses, and cumulative net cash flow in Indian Rupees (₹).',
    chartLegendRevenue: 'Monthly Revenue',
    chartLegendExpense: 'Operating Cost + EMI',
    chartLegendProfit: 'Cumulative Cash Flow',
    schemeTitle: 'Matched Government Scheme & Subsidy',
    schemeSubsidyRate: 'Eligible Subsidy Rate',
    schemeSubsidyAmount: 'Estimated Subsidy Grant',
    schemeNetLoan: 'Net Bank Loan Required',
    schemeInterestTenure: 'Estimated Rate & Tenure',
    advisoryTitle: 'Simple Business Advisory Summary',
    marketInsightTitle: 'Local Market & Execution Guidance',
    costTableTitle: 'Itemized Project Cost Breakdown',
    costItemCol: 'Cost Head',
    costTypeCol: 'Classification',
    costAmountCol: 'Amount (₹)',
    downloadPdfBtn: 'Download Bank-Ready DPR (PDF)',
    downloadingPdfBtn: 'Preparing PDF...',
    shareWhatsappBtn: 'Share via WhatsApp',
    createAnotherBtn: 'Create New Loan Plan',
    noReportTitle: 'No Loan Report Found Yet',
    noReportDesc: 'Share your business idea in the advisor workspace to generate a complete bankable report.',
    goToAdvisorBtn: 'Go to Business Advisor',
    auditSealTitle: 'GRAMINARTHA AI — VERIFIED BANKABLE DPR',
    auditSealIdLabel: 'Audit ID',
    auditSealStatusLabel: 'Status',
    auditSealDscrLabel: 'DSCR',
    auditSealShaLabel: 'SHA-256',
    auditSealScanHint: 'Scan QR to verify financial integrity & scheme compliance',
    auditSealVerifyBtn: 'Verify Live Seal',
    navHistory: 'Report History',
    termsConsentLabelPrefix: 'I have read and agree to the',
    termsLinkText: 'Terms & Conditions',
    privacyLinkText: 'Privacy Policy',
    termsConsentLabelSuffix: 'to unlock report creation and PDF downloads.',
    termsRequiredError: 'Please agree to the Terms & Conditions and Privacy Policy before continuing.',
    termsGateTitle: 'Accept Terms & Conditions and Privacy Policy',
    termsGateSubtitle: 'Before creating a Detailed Project Report or downloading/generating your bank-ready PDF, please confirm that you agree to our Terms & Conditions and Privacy Policy.',
    termsGateBullet1: 'Financial projections and scheme subsidies are standardized planning estimates for bank appraisal.',
    termsGateBullet2: 'Applicant names and mobile numbers stay strictly on your device and are never uploaded.',
    termsGateBullet3: 'Your non-PII report generation count and PDF history are tracked to keep your before/after records.',
    termsGateAgreeBtn: 'I Agree — Unlock Report & PDF Access',
    termsAcceptedBadge: 'Terms & Privacy Agreed',
    historyTitle: 'Report & PDF Generation History',
    historySubtitle: 'Track every bank-ready PDF you generated in sequence (before and after), along with your personal sign-in logs.',
    historyTotalLabel: 'Total Reports / PDFs Created',
    historyDownloadsLabel: 'PDF Downloads',
    historyBeforeLabel: 'Before (Previous PDF)',
    historyAfterLabel: 'After (Latest PDF)',
    historyBeforeAfterTitle: 'Before vs. After Progression',
    historyTimelineTitle: 'Your Generated PDFs (Chronological Record)',
    historyLoginLogsTitle: 'My Login & Session Logs',
    historyLoginLogsEmpty: 'No sign-in logs recorded for your account yet.',
    historyEmptyTitle: 'No generated PDFs recorded yet',
    historyEmptyDesc: 'Create your first bank-ready loan report in the Loan Advisor to start tracking your before and after PDF history.',
    historyOpenReportBtn: 'Open Report',
    historyDownloadPdfBtn: 'Download PDF',
    historyViewAllBtn: 'View Full History',
    chatbotTitle: 'Gramin AI Assistant',
    chatbotSubtitle: 'Ask anything about loans, subsidies, or DPR steps',
    chatbotOpenBtn: 'Ask Gramin AI',
    chatbotPlaceholder: 'Ask what you did not understand...',
    chatbotGreeting:
      'Namaste! I am Gramin AI. Ask me about Mudra, PMEGP, Udyogini schemes, DSCR, EMI, or how to create and download your DPR PDF.',
    chatbotEmailBtn: 'Send Inquiry to Mail',
    chatbotQuick1: 'What is DSCR and why do banks check it?',
    chatbotQuick2: 'Mudra vs PMEGP: which scheme fits me?',
    chatbotQuick3: 'How do Terms consent & PDF history work?',
    chatbotQuick4: 'How do I send an inquiry to support email?',
  },

  kn: {
    brandName: 'ಗ್ರಾಮೀಣಅರ್ಥ AI',
    navHome: 'ಮುಖಪುಟ',
    navAdvisor: 'ಸಾಲ ಸಲಹೆಗಾರ',
    navYojanas: 'ಯೋಜನೆಗಳು ಮತ್ತು ಸಾಲ',
    navLogin: 'ಲಾಗಿನ್',
    navSampleReport: 'ಮಾದರಿ ವರದಿ',
    ctaStartPlan: 'ಉಚಿತ ಸಾಲ ಯೋಜನೆ ಆರಂಭಿಸಿ',

    heroEyebrow: 'ಗ್ರಾಮೀಣ ಸಣ್ಣ ಉದ್ಯಮ ಹಣಕಾಸು ಸಿದ್ಧತೆ',
    heroHeadline: 'ನಿಮ್ಮ ವ್ಯಾಪಾರ ಕೌಶಲ್ಯವನ್ನು 2 ನಿಮಿಷಗಳಲ್ಲಿ ಬ್ಯಾಂಕ್-ಸಿದ್ಧ ಸಾಲ ವರದಿಯನ್ನಾಗಿ ಪರಿವರ್ತಿಸಿ',
    heroSubheadline:
      'ನಿಮ್ಮ ಸಣ್ಣ ವ್ಯಾಪಾರದ ಕಲ್ಪನೆಯನ್ನು ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ. ಸ್ಥಳೀಯ ವೆಚ್ಚದ ಅಂದಾಜು, ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ಹೊಂದಾಣಿಕೆ ಮತ್ತು ಬ್ಯಾಂಕ್ ವ್ಯವಸ್ಥಾಪಕರಿಗೆ ಸಿದ್ಧವಾದ PDF ವರದಿಯನ್ನು ಪಡೆಯಿರಿ.',
    heroPrimaryCta: 'ಉಚಿತ ಸಾಲ ಯೋಜನೆ ಆರಂಭಿಸಿ',
    heroSecondaryCta: 'ಮಾದರಿ ವರದಿ ನೋಡಿ',
    heroImageCaption: 'ಭಾರತದ ಗ್ರಾಮೀಣ ಕುಶಲಕರ್ಮಿಗಳು, ಹೈನುಗಾರರು, ಟೈಲರ್‌ಗಳು ಮತ್ತು ಸಣ್ಣ ಅಂಗಡಿಯವರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
    trustHeading: 'ಪ್ರಮುಖ ಗ್ರಾಮೀಣ ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ ಯೋಜನೆಗಳಿಗೆ ಅನುಗುಣವಾಗಿದೆ',
    trustMudra: 'ಪಿಎಂ ಮುದ್ರಾ ಯೋಜನೆ (ಶಿಶು ಮತ್ತು ಕಿಶೋರ್)',
    trustPmegp: 'ಪಿಎಂಇಜಿಪಿ ಗ್ರಾಮೀಣ ಸಬ್ಸಿಡಿ (25% – 35%)',
    trustUdyogini: 'ಕರ್ನಾಟಕ ಉದ್ಯೋಗಿನಿ ಮಹಿಳಾ ಯೋಜನೆ',
    stepsSectionTitle: 'ಬ್ಯಾಂಕ್ ವರದಿ ಪಡೆಯಲು ಮೂರು ಸರಳ ಹಂತಗಳು',
    stepsSectionSubtitle: 'ನೀವು ನೇರವಾಗಿ ಅಥವಾ ಗ್ರಾಮ್ ಒನ್ / CSC ಕೇಂದ್ರದ ಮೂಲಕ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದರೂ ಸುಲಭವಾಗುವಂತೆ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ.',
    step1Title: '1. ನಿಮ್ಮ ಕಲ್ಪನೆಯನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ',
    step1Desc: 'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಧ್ವನಿ ಬಳಸಿ ಮಾತನಾಡಿ, ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ಆರಂಭಿಕ ಬಜೆಟ್ ಆಯ್ಕೆಮಾಡಿ.',
    step2Title: '2. ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಸಬ್ಸಿಡಿ ಮಾಹಿತಿ ಪಡೆಯಿರಿ',
    step2Desc: 'ಯಂತ್ರೋಪಕರಣ ವೆಚ್ಚ, ಮಾಸಿಕ ಲಾಭದ ಅಂದಾಜು, ಸುರಕ್ಷಿತ EMI ಮತ್ತು ಅರ್ಹ ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ವಿವರಗಳನ್ನು ಪಡೆಯಿರಿ.',
    step3Title: '3. ಬ್ಯಾಂಕ್-ಸಿದ್ಧ DPR PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    step3Desc: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಗ್ರಾಮೀಣ ಬ್ಯಾಂಕ್ ಶಾಖೆಗೆ ನೀಡಲು ವರದಿಯನ್ನು ಪ್ರಿಂಟ್ ಮಾಡಿ ಅಥವಾ WhatsApp ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ.',
    impactTitle: 'ಬ್ಯಾಂಕ್‌ಗಳು ನಂಬುವ ಸ್ಪಷ್ಟ ಹಣಕಾಸು ಅಂಕಿಅಂಶಗಳು',
    impactSubtitle: 'ಪ್ರತಿ ವರದಿಯು ಬಂಡವಾಳ ವೆಚ್ಚ, ದುಡಿಯುವ ಬಂಡವಾಳ, ಮಾಸಿಕ ನಗದು ಹರಿವು ಮತ್ತು ಮರುಪಾವತಿ ಸುರಕ್ಷತೆಯನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲೆಕ್ಕಹಾಕುತ್ತದೆ.',
    impactStat1Value: '2 ನಿಮಿಷ',
    impactStat1Label: 'ಧ್ವನಿ ಕಲ್ಪನೆಯಿಂದ ಸಂಪೂರ್ಣ ಸಾಲ ವರದಿಯವರೆಗೆ',
    impactStat2Value: '100%',
    impactStat2Label: 'ಅರ್ಜಿದಾರರ ಹೆಸರು ಮತ್ತು ಫೋನ್ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಸುರಕ್ಷಿತ',
    impactStat3Value: '35%',
    impactStat3Label: 'ಗರಿಷ್ಠ ಅರ್ಹ ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ಸ್ವಯಂಚಾಲಿತ ಲೆಕ್ಕಾಚಾರ',
    tabVoiceTitle: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್',
    tabVoiceSub: 'EN, ಕನ್ನಡ, हिंदी',
    tabSubsidyTitle: 'ಸಬ್ಸಿಡಿಗಳು',
    tabSubsidySub: 'ಮುದ್ರಾ, PMEGP, ಉದ್ಯೋಗಿನಿ',
    tabCashflowTitle: 'ನಗದು ಹರಿವು',
    tabCashflowSub: '12-ತಿಂಗಳ ಬ್ರೇಕ್-ಈವೆನ್',
    tabExportTitle: 'ಬ್ಯಾಂಕ್ PDF',
    tabExportSub: 'ಪ್ರಿಂಟ್ ಮತ್ತು WhatsApp',
    tabCashflowDesc: 'ಮಾಸಿಕ ಆದಾಯ, ನಿರ್ವಹಣಾ ವೆಚ್ಚ, ಸುರಕ್ಷಿತ EMI ಮಿತಿ ಮತ್ತು ನಿಮ್ಮ ಉದ್ಯಮವು ಲಾಭದಾಯಕವಾಗುವ ನಿಖರ ತಿಂಗಳನ್ನು ನೋಡಿ.',
    tabExportDesc: 'ಬ್ಯಾಂಕ್ ವ್ಯವಸ್ಥಾಪಕರಿಗೆ ಸಿದ್ಧವಾದ ವಿವರವಾದ ಯೋಜನಾ ವರದಿ (PDF) ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ WhatsApp ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ.',
    footerPrivacyNote: 'ಗೌಪ್ಯತೆ ಭರವಸೆ: ವೈಯಕ್ತಿಕ ಹೆಸರು ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಯುತ್ತದೆ, ಹೊರಗಿನ ಸರ್ವರ್‌ಗಳಿಗೆ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.',
    footerTagline: 'ಗ್ರಾಮೀಣಅರ್ಥ AI · ಸ್ಥಳೀಯ ಸಣ್ಣ ಉದ್ಯಮ ಸಲಹಾ ವೇದಿಕೆ',

    loginTitle: 'ನಿಮ್ಮ ಸಾಲ ಯೋಜನೆ ಕಾರ್ಯಕ್ಷೇತ್ರವನ್ನು ತೆರೆಯಿರಿ',
    loginSubtitle: 'ಖಾತೆ ರಚಿಸದೆ ತಕ್ಷಣ ಪ್ರಾರಂಭಿಸಿ, ಅಥವಾ ಗ್ರಾಮ್ ಒನ್ / CSC ಆಪರೇಟರ್ ಆಗಿ ಲಾಗಿನ್ ಆಗಿ.',
    guestSectionTitle: 'ಗ್ರಾಮೀಣ ಉದ್ಯಮಿ — ತಕ್ಷಣದ ಪ್ರವೇಶ',
    guestSectionDesc: 'ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ನೋಂದಣಿ ಅಗತ್ಯವಿಲ್ಲ. ಎರಡು ನಿಮಿಷಗಳಲ್ಲಿ ಬ್ಯಾಂಕ್-ಸಿದ್ಧ ಸಾಲ ವರದಿಯನ್ನು ರಚಿಸಲು ಪ್ರಾರಂಭಿಸಿ.',
    guestButton: 'ಗ್ರಾಮೀಣ ಉದ್ಯಮಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ (ತಕ್ಷಣದ ಪ್ರವೇಶ)',
    operatorDivider: 'ಅಥವಾ CSC / ಗ್ರಾಮ್ ಒನ್ ಕೇಂದ್ರಗಳಿಗಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    operatorTitle: 'CSC / ಗ್ರಾಮ್ ಒನ್ ಆಪರೇಟರ್ ಪೋರ್ಟಲ್',
    operatorDesc: 'ಹಲವು ಗ್ರಾಮಸ್ಥರ ಅರ್ಜಿ ವರದಿಗಳನ್ನು ಉಳಿಸಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ.',
    googleSignInBtn: 'Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    gmailSectionLabel: 'Gmail / ಇಮೇಲ್ ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    gmailPlaceholder: 'name@gmail.com',
    passwordPlaceholder: 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು)',
    signInBtn: 'ಸೈನ್ ಇನ್',
    createAccountBtn: 'ಖಾತೆ ರಚಿಸಿ',
    switchToSignup: 'ಹೊಸ CSC ಆಪರೇಟರ್? Gmail ಮೂಲಕ ಖಾತೆ ರಚಿಸಿ',
    switchToSignin: 'ಈಗಾಗಲೇ Gmail ಖಾತೆ ಇದೆಯೇ? ಸೈನ್ ಇನ್ ಮಾಡಿ',
    cscSavedReportsTitle: 'ಈ ಸಾಧನದಲ್ಲಿ ಇತ್ತೀಚಿನ ಅರ್ಜಿದಾರರ ವರದಿಗಳು',
    cscOpenReport: 'ವರದಿ ತೆರೆಯಿರಿ',
    authRequiredNotice: 'ಸಾಲ ಸಲಹೆಗಾರರನ್ನು ಬಳಸಲು ಮತ್ತು ಪೂರ್ಣ ವರದಿಗಳನ್ನು ನೋಡಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ತಕ್ಷಣದ ಪ್ರವೇಶವನ್ನು ಆರಿಸಿ.',
    signOutBtn: 'ಸೈನ್ ಔಟ್',

    advisorTitle: 'ನಿಮ್ಮ ವ್ಯಾಪಾರದ ಕಲ್ಪನೆಯನ್ನು ತಿಳಿಸಿ',
    advisorSubtitle: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಲು ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿರಿ, ಅಥವಾ ಕೆಳಗಿನ ಆಯ್ಕೆಗಳನ್ನು ಆರಿಸಿ.',
    listenGuideBtn: 'ಮಾರ್ಗದರ್ಶಿ ಆಲಿಸಿ',
    stopGuideBtn: 'ಆಡಿಯೋ ನಿಲ್ಲಿಸಿ',
    guideVoiceScript:
      'ಗ್ರಾಮೀಣಅರ್ಥ ಎಐ ಸಾಲ ಸಲಹೆಗಾರರಿಗೆ ಸ್ವಾಗತ. ಮೊದಲು, ನಿಮ್ಮ ವ್ಯಾಪಾರ ಕಲ್ಪನೆಯನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ತ್ವರಿತ ಉದಾಹರಣೆಯನ್ನು ಆರಿಸಿ. ನಂತರ ಹೊಸ ಅಥವಾ ಇರುವ ವ್ಯಾಪಾರ, ಜಿಲ್ಲೆ, ಗ್ರಾಮೀಣ ಅಥವಾ ಪಟ್ಟಣ ಪ್ರದೇಶ, ಆರಂಭಿಕ ಬಜೆಟ್, ಕೈಯಲ್ಲಿರುವ ನಗದು ಮತ್ತು ನಿಮ್ಮ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ. ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ.',
    ideaLabel: 'ನೀವು ಯಾವ ವ್ಯಾಪಾರವನ್ನು ಪ್ರಾರಂಭಿಸಲು ಅಥವಾ ಬೆಳೆಸಲು ಬಯಸುತ್ತೀರಿ?',
    ideaPlaceholder: 'ಉದಾಹರಣೆ: ದಾವಣಗೆರೆಯಲ್ಲಿ 2 ಎಲೆಕ್ಟ್ರಿಕ್ ಹೊಲಿಗೆ ಯಂತ್ರಗಳೊಂದಿಗೆ ಟೈಲರಿಂಗ್ ಮತ್ತು ಬ್ಲೌಸ್ ಸ್ಟಿಚಿಂಗ್ ಘಟಕ...',
    voiceStartBtn: 'ಧ್ವನಿಯ ಮೂಲಕ ತಿಳಿಸಿ',
    voiceStopBtn: 'ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    voiceListeningText: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    voiceUnsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೇಲಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ.',
    quickIdeasLabel: 'ತ್ವರಿತ ಉದಾಹರಣೆಗಳು:',
    businessStageLabel: 'ವ್ಯಾಪಾರದ ಹಂತ',
    stageNewBtn: 'ಹೊಸ ವ್ಯಾಪಾರ (ಮೊದಲಿನಿಂದ ಆರಂಭ)',
    stageExistingBtn: 'ಇರುವ ವ್ಯಾಪಾರವನ್ನು ವಿಸ್ತರಿಸಿ',
    districtLabel: 'ಜಿಲ್ಲೆ / ತಾಲ್ಲೂಕು ಆಯ್ಕೆಮಾಡಿ',
    addressSectionLabel: 'ನಿಮ್ಮ ವಿಳಾಸ (ದೇಶ, ರಾಜ್ಯ, ಜಿಲ್ಲೆ ಮತ್ತು ಗ್ರಾಮ ಪಿನ್‌ಕೋಡ್)',
    countryLabel: '1. ದೇಶ (Country)',
    stateLabel: '2. ರಾಜ್ಯ (State)',
    districtInputLabel: '3. ಜಿಲ್ಲೆ (District)',
    districtPlaceholder: 'ಜಿಲ್ಲೆ ಹೆಸರು ನಮೂದಿಸಿ ಅಥವಾ ಆರಿಸಿ',
    villageLabel: '4. ಗ್ರಾಮ / ಪಟ್ಟಣ (Village)',
    villagePlaceholder: 'ಉದಾ. ಹೊನ್ನಾಳಿ / ಆನಗೋಡು',
    pincodeLabel: 'ಗ್ರಾಮ ಪಿನ್‌ಕೋಡ್ (6 ಅಂಕೆಗಳು)',
    pincodePlaceholder: 'ಉದಾ. 577001',
    pincodeInvalidError: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 6-ಅಂಕಿಯ ಗ್ರಾಮ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ.',
    customTalukLabel: 'ಅಥವಾ ತಾಲ್ಲೂಕು / ಗ್ರಾಮ ನಮೂದಿಸಿ',
    customTalukPlaceholder: 'ಉದಾ. ಹೊನ್ನಾಳಿ / ನ್ಯಾಮತಿ',
    areaTypeLabel: 'ಪ್ರದೇಶದ ಪ್ರಕಾರ (ಸಬ್ಸಿಡಿ ಲೆಕ್ಕಾಚಾರಕ್ಕೆ)',
    areaRuralBtn: 'ಗ್ರಾಮೀಣ / ಹಳ್ಳಿ (35% ವರೆಗೆ ಸಬ್ಸಿಡಿ)',
    areaUrbanBtn: 'ಪಟ್ಟಣ / ನಗರ ಪ್ರದೇಶ (25% ವರೆಗೆ ಸಬ್ಸಿಡಿ)',
    budgetLabel: 'ಆರಂಭಿಕ ಬಜೆಟ್ (ಒಟ್ಟು ಯೋಜನಾ ವೆಚ್ಚ)',
    customBudgetLabel: 'ಅಥವಾ ನಿಮ್ಮದೇ ಮೊತ್ತ ನಮೂದಿಸಿ (₹)',
    customBudgetPlaceholder: 'ಉದಾ. 120000',
    ownContributionLabel: 'ಸ್ವಂತ ಬಂಡವಾಳ / ಕೈಯಲ್ಲಿರುವ ನಗದು',
    ownCashLabel: 'ಸ್ವಂತ ನಗದು',
    loanNeededLabel: 'ಅಂದಾಜು ಬ್ಯಾಂಕ್ ಸಾಲದ ಅಗತ್ಯ',
    categoryLabel: 'ಅರ್ಜಿದಾರರ ವರ್ಗ (ಸಬ್ಸಿಡಿ ಲೆಕ್ಕಾಚಾರಕ್ಕಾಗಿ)',
    catWomen: 'ಮಹಿಳೆಯರು',
    catScSt: 'SC / ST',
    catObc: 'OBC',
    catGeneral: 'ಸಾಮಾನ್ಯ (General)',
    recentYojanasTitle: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ಗೆ ಹೊಂದುವ ಇತ್ತೀಚಿನ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    recentYojanasSubtitle: 'ನಿಮ್ಮ ವ್ಯಾಪಾರ, ರಾಜ್ಯ ಮತ್ತು ವರ್ಗಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಆಯ್ಕೆಯಾದ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಸಬ್ಸಿಡಿ ಯೋಜನೆಗಳು.',
    yojanaLimitLabel: 'ಸಾಲ / ಅನುದಾನ ಮಿತಿ',
    yojanaInterestLabel: 'ಬಡ್ಡಿ ದರ',
    yojanaVisitPortal: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್',
    yojanaHubTitle: 'ಇತ್ತೀಚಿನ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಖಾಸಗಿ ವ್ಯಾಪಾರ ಸಾಲಗಳು',
    yojanaHubSubtitle: 'ಪ್ರಸ್ತುತ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಸಬ್ಸಿಡಿ ಯೋಜನೆಗಳು ಹಾಗೂ ಖಾಸಗಿ ಬ್ಯಾಂಕ್ / NBFC ಸಣ್ಣ ಉದ್ಯಮ ಸಾಲಗಳನ್ನು ನೇರವಾಗಿ ಪಡೆಯಿರಿ; ಹೊಸ ಯೋಜನೆ ಬಂದಾಗ ತಕ್ಷಣ ರಿಫ್ರೆಶ್ ಆಗುತ್ತದೆ.',
    yojanaTabAll: 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು ಮತ್ತು ಸಾಲಗಳು',
    yojanaTabGovt: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    yojanaTabPrivate: 'ಖಾಸಗಿ ಮತ್ತು ಬ್ಯಾಂಕ್ ಸಾಲಗಳು',
    yojanaRefreshBtn: 'ಈಗಲೇ ರಿಫ್ರೆಶ್ ಮಾಡಿ',
    yojanaRefreshingBtn: 'ಹೊಸ ನವೀಕರಣಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    yojanaNewAlertTitle: 'ಹೊಸ ಯೋಜನೆ ಅಥವಾ ಸಾಲದ ಮಾಹಿತಿ ಪತ್ತೆಯಾಗಿದೆ ಮತ್ತು ನವೀಕರಿಸಲಾಗಿದೆ!',
    yojanaNewBadge: 'ಹೊಸದು',
    yojanaLiveFeedTitle: 'ಪ್ರಸ್ತುತ ಯೋಜನೆ ಮತ್ತು ಸಾಲದ ಪ್ರಕಟಣೆಗಳು (ಲೈವ್)',
    yojanaLiveFeedSub: 'ಅಧಿಕೃತ PIB ಮತ್ತು ಭಾರತೀಯ MSME ಸಾಲ ಮೂಲಗಳಿಂದ ತಾಜಾ ಮಾಹಿತಿ. ಹೊಸ ಯೋಜನೆಗಳಿಗಾಗಿ ಪ್ರತಿ 45 ಸೆಕೆಂಡಿಗೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    yojanaPrivateSectionTitle: 'ಖಾಸಗಿ ಬ್ಯಾಂಕ್, ಸ್ಮಾಲ್ ಫೈನಾನ್ಸ್ ಮತ್ತು NBFC ಸಾಲಗಳು',
    yojanaPrivateSectionSub: 'ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ಯೋಜನೆಗಳೊಂದಿಗೆ ಖಾಸಗಿ ಬ್ಯಾಂಕ್ ಬಡ್ಡಿ ದರ ಮತ್ತು ಸಾಲದ ಮಿತಿಗಳನ್ನು ಹೋಲಿಸಿ.',
    yojanaOpenAdvisorBtn: 'ಸಾಲ DPR ತಯಾರಿಸಿ',
    piiTitle: 'ಅರ್ಜಿದಾರರ ಹೆಸರು ಮತ್ತು ಫೋನ್ (PDF ಗಾಗಿ ಮಾತ್ರ)',
    piiPrivacyBadge: 'ಸಾಧನ-ಮಾತ್ರ ಗೌಪ್ಯತೆ',
    piiPrivacyDesc: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತದೆ—ಹೊರಗಿನ ಸರ್ವರ್‌ಗಳಿಗೆ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ. ಅಂತಿಮ PDF ಪ್ರಿಂಟ್ ಮಾಡುವಾಗ ಮಾತ್ರ ಸೇರಿಸಲಾಗುತ್ತದೆ.',
    applicantNameLabel: 'ಅರ್ಜಿದಾರರ ಪೂರ್ಣ ಹೆಸರು (ಐಚ್ಛಿಕ)',
    applicantNamePlaceholder: 'ಉದಾ. ಲಕ್ಷ್ಮಮ್ಮ ಕೆ.',
    applicantPhoneLabel: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)',
    applicantPhonePlaceholder: 'ಉದಾ. 98450 12345',
    resetFormBtn: 'ಫಾರ್ಮ್ ಮರುಹೊಂದಿಸಿ',
    generateBtn: 'ಬ್ಯಾಂಕ್-ಸಿದ್ಧ ವರದಿ ತಯಾರಿಸಿ',
    generatingBtn: 'ನಿಮ್ಮ ಬ್ಯಾಂಕ್-ಯೋಗ್ಯ ವರದಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    ideaRequiredError: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ವ್ಯಾಪಾರ ಕಲ್ಪನೆಯ ಬಗ್ಗೆ ಸಣ್ಣ ವಿವರಣೆಯನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    budgetInvalidError: 'ದಯವಿಟ್ಟು ಕನಿಷ್ಠ ₹10,000 ಅಥವಾ ಹೆಚ್ಚಿನ ಬಜೆಟ್ ನಮೂದಿಸಿ.',

    reportHeaderLabel: 'ವಿವರವಾದ ಯೋಜನಾ ವರದಿ (DPR)',
    verifiedBadge: 'ಪರಿಶೀಲಿಸಿದ ಬ್ಯಾಂಕ್ ಯೋಗ್ಯ ವರದಿ',
    applicantDetailsLabel: 'ಅರ್ಜಿದಾರರು',
    guestApplicantFallback: 'ಗ್ರಾಮೀಣ ಸಣ್ಣ ಉದ್ಯಮಿ',
    generatedOnLabel: 'ವರದಿ ದಿನಾಂಕ',
    districtTagLabel: 'ಸ್ಥಳ',
    addressTagLabel: 'ವಿಳಾಸ',
    categoryTagLabel: 'ವರ್ಗ',
    eligibleYojanasReportTitle: 'ನಿಮ್ಮ ವ್ಯಾಪಾರಕ್ಕೆ ಅನ್ವಯವಾಗುವ ಇತ್ತೀಚಿನ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    eligibleYojanasReportSub: 'ಸ್ಥಳೀಯ ಬ್ಯಾಂಕ್ ಅಥವಾ CSC ಕೇಂದ್ರದಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸುವಾಗ ನೀವು ಬಳಸಬಹುದಾದ ಪ್ರಮುಖ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಯೋಜನೆಗಳು (2024–26).',
    kpiTotalCost: 'ಒಟ್ಟು ಯೋಜನಾ ವೆಚ್ಚ',
    kpiCostSplit: 'ಸ್ಥಿರ ಬಂಡವಾಳ + ದುಡಿಯುವ ಬಂಡವಾಳ',
    kpiMonthlyProfit: 'ನಿರೀಕ್ಷಿತ ಮಾಸಿಕ ಲಾಭ',
    kpiSafeEmi: 'ಸುರಕ್ಷಿತ ಮಾಸಿಕ EMI',
    kpiEmiNote: '36-ತಿಂಗಳ ಮರುಪಾವತಿ ಅಂದಾಜು',
    kpiBreakEven: 'ಬ್ರೇಕ್-ಈವೆನ್ ಅವಧಿ',
    monthsUnit: 'ತಿಂಗಳುಗಳು',
    chartTitle: '12-ತಿಂಗಳ ನಿರೀಕ್ಷಿತ ನಗದು ಹರಿವು ಮತ್ತು ಬ್ರೇಕ್-ಈವೆನ್',
    chartSubtitle: 'ಭಾರತೀಯ ರೂಪಾಯಿಗಳಲ್ಲಿ (₹) ಮಾಸಿಕ ಆದಾಯ, ವೆಚ್ಚ ಮತ್ತು ಸಂಚಿತ ನಿವ್ವಳ ಲಾಭ.',
    chartLegendRevenue: 'ಮಾಸಿಕ ಆದಾಯ',
    chartLegendExpense: 'ನಿರ್ವಹಣಾ ವೆಚ್ಚ + EMI',
    chartLegendProfit: 'ಸಂಚಿತ ನಗದು ಹರಿವು',
    schemeTitle: 'ಹೊಂದಾಣಿಕೆಯಾದ ಸರ್ಕಾರಿ ಯೋಜನೆ ಮತ್ತು ಸಬ್ಸಿಡಿ',
    schemeSubsidyRate: 'ಅರ್ಹ ಸಬ್ಸಿಡಿ ದರ',
    schemeSubsidyAmount: 'ಅಂದಾಜು ಸಬ್ಸಿಡಿ ಮೊತ್ತ',
    schemeNetLoan: 'ಅಗತ್ಯವಿರುವ ನಿವ್ವಳ ಬ್ಯಾಂಕ್ ಸಾಲ',
    schemeInterestTenure: 'ಅಂದಾಜು ಬಡ್ಡಿ ದರ ಮತ್ತು ಅವಧಿ',
    advisoryTitle: 'ಸರಳ ವ್ಯಾಪಾರ ಸಲಹಾ ಸಾರಾಂಶ',
    marketInsightTitle: 'ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಅನುಷ್ಠಾನ ಮಾರ್ಗದರ್ಶನ',
    costTableTitle: 'ಯೋಜನಾ ವೆಚ್ಚದ ವಿವರವಾದ ಪಟ್ಟಿ',
    costItemCol: 'ವೆಚ್ಚದ ವಿವರ',
    costTypeCol: 'ವರ್ಗೀಕರಣ',
    costAmountCol: 'ಮೊತ್ತ (₹)',
    downloadPdfBtn: 'ಬ್ಯಾಂಕ್-ಸಿದ್ಧ DPR (PDF) ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    downloadingPdfBtn: 'PDF ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    shareWhatsappBtn: 'WhatsApp ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ',
    createAnotherBtn: 'ಹೊಸ ಸಾಲ ಯೋಜನೆ ರಚಿಸಿ',
    noReportTitle: 'ಯಾವುದೇ ಸಾಲ ವರದಿ ಕಂಡುಬಂದಿಲ್ಲ',
    noReportDesc: 'ಸಂಪೂರ್ಣ ಬ್ಯಾಂಕ್ ವರದಿಯನ್ನು ರಚಿಸಲು ಸಲಹಾ ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ವ್ಯಾಪಾರ ಕಲ್ಪನೆಯನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.',
    goToAdvisorBtn: 'ವ್ಯಾಪಾರ ಸಲಹೆಗಾರರಿಗೆ ಹೋಗಿ',
    auditSealTitle: 'ಗ್ರಾಮೀಣಅರ್ಥ AI — ಪರಿಶೀಲಿಸಿದ ಬ್ಯಾಂಕ್-ಯೋಗ್ಯ DPR',
    auditSealIdLabel: 'ಆಡಿಟ್ ID',
    auditSealStatusLabel: 'ಸ್ಥಿತಿ',
    auditSealDscrLabel: 'DSCR',
    auditSealShaLabel: 'SHA-256',
    auditSealScanHint: 'ಹಣಕಾಸು ಸುರಕ್ಷತೆ ಮತ್ತು ಯೋಜನೆ ಅನುಸರಣೆ ಪರಿಶೀಲಿಸಲು QR ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    auditSealVerifyBtn: 'ಲೈವ್ ಸೀಲ್ ಪರಿಶೀಲಿಸಿ',
    navHistory: 'ವರದಿ ಇತಿಹಾಸ',
    termsConsentLabelPrefix: 'ವರದಿ ರಚನೆ ಮತ್ತು PDF ಡೌನ್‌ಲೋಡ್ ಅನುಮತಿಗಾಗಿ ನಾನು',
    termsLinkText: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
    privacyLinkText: 'ಗೌಪ್ಯತಾ ನೀತಿ',
    termsConsentLabelSuffix: 'ಗೆ ಒಪ್ಪುತ್ತೇನೆ.',
    termsRequiredError: 'ಮುಂದುವರಿಯುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು ಹಾಗೂ ಗೌಪ್ಯತಾ ನೀತಿಗೆ ಒಪ್ಪಿಗೆ ನೀಡಿ.',
    termsGateTitle: 'ನಿಯಮಗಳು, ಷರತ್ತುಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ನೀತಿಗೆ ಒಪ್ಪಿಗೆ ನೀಡಿ',
    termsGateSubtitle: 'ಬ್ಯಾಂಕ್ ವರದಿ (DPR) ರಚಿಸುವ ಅಥವಾ PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡುವ ಮೊದಲು, ದಯವಿಟ್ಟು ನಮ್ಮ ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ನೀತಿಯನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಿ.',
    termsGateBullet1: 'ಹಣಕಾಸು ಅಂದಾಜುಗಳು ಮತ್ತು ಸಬ್ಸಿಡಿ ಲೆಕ್ಕಾಚಾರಗಳು ಬ್ಯಾಂಕ್ ಮೌಲ್ಯಮಾಪನಕ್ಕಾಗಿ ಮಾರ್ಗದರ್ಶಿ ಅಂಕಿಅಂಶಗಳಾಗಿವೆ.',
    termsGateBullet2: 'ಅರ್ಜಿದಾರರ ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತದೆ, ಸರ್ವರ್‌ಗೆ ಹೋಗುವುದಿಲ್ಲ.',
    termsGateBullet3: 'ನಿಮ್ಮ ಹಿಂದಿನ ಮತ್ತು ನಂತರದ ವರದಿಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ನೀವು ರಚಿಸಿದ PDF ಸಂಖ್ಯೆ ಮತ್ತು ಇತಿಹಾಸವನ್ನು ಉಳಿಸಲಾಗುತ್ತದೆ.',
    termsGateAgreeBtn: 'ನಾನು ಒಪ್ಪುತ್ತೇನೆ — ವರದಿ ಮತ್ತು PDF ಅನುಮತಿ ಪಡೆಯಿರಿ',
    termsAcceptedBadge: 'ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತೆ ಒಪ್ಪಲಾಗಿದೆ',
    historyTitle: 'ವರದಿ ಮತ್ತು PDF ರಚನೆ ಇತಿಹಾಸ',
    historySubtitle: 'ನೀವು ರಚಿಸಿದ ಪ್ರತಿ ಬ್ಯಾಂಕ್-ಸಿದ್ಧ PDF (ಹಿಂದಿನದು ಮತ್ತು ನಂತರದ್ದು) ಹಾಗೂ ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಲಾಗಿನ್ ಲಾಗ್‌ಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
    historyTotalLabel: 'ಒಟ್ಟು ರಚಿಸಿದ ವರದಿಗಳು / PDF',
    historyDownloadsLabel: 'PDF ಡೌನ್‌ಲೋಡ್‌ಗಳು',
    historyBeforeLabel: 'ಮೊದಲು (ಹಿಂದಿನ PDF)',
    historyAfterLabel: 'ನಂತರ (ಇತ್ತೀಚಿನ PDF)',
    historyBeforeAfterTitle: 'ಮೊದಲು ಮತ್ತು ನಂತರದ ವರದಿ ಹೋಲಿಕೆ',
    historyTimelineTitle: 'ನಿಮ್ಮ ರಚಿಸಿದ PDF ಗಳ ಕ್ರಮಬದ್ಧ ದಾಖಲೆ',
    historyLoginLogsTitle: 'ನನ್ನ ಲಾಗಿನ್ ಮತ್ತು ಸೆಷನ್ ಲಾಗ್‌ಗಳು',
    historyLoginLogsEmpty: 'ನಿಮ್ಮ ಖಾತೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ಲಾಗಿನ್ ಲಾಗ್‌ಗಳು ದಾಖಲಾಗಿಲ್ಲ.',
    historyEmptyTitle: 'ಇನ್ನೂ ಯಾವುದೇ PDF ದಾಖಲಾಗಿಲ್ಲ',
    historyEmptyDesc: 'ನಿಮ್ಮ ಮೊದಲ ಮತ್ತು ನಂತರದ PDF ಇತಿಹಾಸವನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಸಾಲ ಸಲಹೆಗಾರರಲ್ಲಿ ನಿಮ್ಮ ಮೊದಲ ವರದಿಯನ್ನು ರಚಿಸಿ.',
    historyOpenReportBtn: 'ವರದಿ ತೆರೆಯಿರಿ',
    historyDownloadPdfBtn: 'PDF ಡೌನ್‌ಲೋಡ್',
    historyViewAllBtn: 'ಪೂರ್ಣ ಇತಿಹಾಸ ನೋಡಿ',
    chatbotTitle: 'ಗ್ರಾಮೀಣ AI ಸಹಾಯಕ',
    chatbotSubtitle: 'ಸಾಲ, ಸಬ್ಸಿಡಿ ಅಥವಾ DPR ಕುರಿತು ಏನನ್ನಾದರೂ ಕೇಳಿ',
    chatbotOpenBtn: 'ಗ್ರಾಮೀಣ AI ಕೇಳಿ',
    chatbotPlaceholder: 'ನಿಮಗೆ ಅರ್ಥವಾಗದ ವಿಷಯವನ್ನು ಇಲ್ಲಿ ಕೇಳಿ...',
    chatbotGreeting:
      'ನಮಸ್ಕಾರ! ನಾನು ಗ್ರಾಮೀಣ AI. ಮುದ್ರಾ, PMEGP, ಉದ್ಯೋಗಿನಿ ಯೋಜನೆಗಳು, DSCR, EMI ಅಥವಾ DPR PDF ಪಡೆಯುವ ಬಗ್ಗೆ ಕೇಳಿ.',
    chatbotEmailBtn: 'ಇಮೇಲ್ ವಿಚಾರಣೆ ಕಳುಹಿಸಿ',
    chatbotQuick1: 'DSCR ಎಂದರೇನು ಮತ್ತು ಬ್ಯಾಂಕ್ ಏಕೆ ಪರಿಶೀಲಿಸುತ್ತದೆ?',
    chatbotQuick2: 'ಮುದ್ರಾ ಅಥವಾ PMEGP: ನನಗೆ ಯಾವುದು ಸೂಕ್ತ?',
    chatbotQuick3: 'ನಿಯಮಗಳ ಒಪ್ಪಿಗೆ ಮತ್ತು PDF ಇತಿಹಾಸ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
    chatbotQuick4: 'ಸಹಾಯ ಇಮೇಲ್‌ಗೆ ವಿಚಾರಣೆ ಕಳುಹಿಸುವುದು ಹೇಗೆ?',
  },

  hi: {
    brandName: 'ग्रामीणअर्थ AI',
    navHome: 'होम',
    navAdvisor: 'ऋण सलाहकार',
    navYojanas: 'योजनाएं और ऋण',
    navLogin: 'लॉगिन',
    navSampleReport: 'नमूना रिपोर्ट',
    ctaStartPlan: 'मुफ्त ऋण योजना शुरू करें',

    heroEyebrow: 'ग्रामीण सूक्ष्म उद्यम वित्तीय तैयारी',
    heroHeadline: '2 मिनट में अपने व्यवसाय कौशल को बैंक-तैयार ऋण रिपोर्ट में बदलें',
    heroSubheadline:
      'अपने छोटे व्यवसाय का विचार हिंदी, कन्नड़ या अंग्रेजी में बोलें या लिखें। स्थानीय लागत अनुमान, सरकारी सब्सिडी मिलान और बैंक प्रबंधकों के लिए तैयार PDF रिपोर्ट प्राप्त करें।',
    heroPrimaryCta: 'मुफ्त ऋण योजना शुरू करें',
    heroSecondaryCta: 'नमूना रिपोर्ट देखें',
    heroImageCaption: 'भारत भर के ग्रामीण कारीगरों, डेयरी किसानों, दर्जियों और ग्राम दुकानदारों के लिए निर्मित।',
    trustHeading: 'प्रमुख ग्रामीण ऋण और सब्सिडी योजनाओं के अनुरूप',
    trustMudra: 'पीएम मुद्रा योजना (शिशु एवं किशोर)',
    trustPmegp: 'पीएमईजीपी ग्रामीण सब्सिडी (25% – 35%)',
    trustUdyogini: 'कर्नाटक उद्योगिनी महिला योजना',
    stepsSectionTitle: 'बैंक-तैयार प्रोजेक्ट रिपोर्ट पाने के तीन आसान चरण',
    stepsSectionSubtitle: 'सीधे आवेदन करने वालों और ग्राम वन / CSC केंद्र संचालकों दोनों के लिए सरल और स्पष्ट।',
    step1Title: '1. अपना विचार बोलें या लिखें',
    step1Desc: 'हिंदी, कन्नड़ या अंग्रेजी में आवाज से बताएं, अपना जिला चुनें और शुरुआती बजट तय करें।',
    step2Title: '2. स्थानीय बाजार और सब्सिडी मिलान पाएं',
    step2Desc: 'मशीनरी लागत, मासिक मुनाफे का अनुमान, सुरक्षित EMI और पात्र सरकारी सब्सिडी की जानकारी प्राप्त करें।',
    step3Title: '3. बैंक-तैयार DPR PDF डाउनलोड करें',
    step3Desc: 'अपनी नजदीकी ग्रामीण बैंक शाखा में जमा करने के लिए रिपोर्ट प्रिंट करें या WhatsApp पर साझा करें।',
    impactTitle: 'स्पष्ट वित्तीय आंकड़े जिन पर बैंक भरोसा करते हैं',
    impactSubtitle: 'हर रिपोर्ट पूंजीगत व्यय, कार्यशील पूंजी, मासिक नकदी प्रवाह और किस्त सुरक्षा की स्वतः गणना करती है।',
    impactStat1Value: '2 मिनट',
    impactStat1Label: 'आवाज विचार से तैयार ऋण रिपोर्ट तक',
    impactStat2Value: '100%',
    impactStat2Label: 'आवेदक का नाम और फोन केवल आपके डिवाइस पर सुरक्षित',
    impactStat3Value: '35%',
    impactStat3Label: 'अधिकतम पात्र सरकारी सब्सिडी का स्वतः मिलान',
    tabVoiceTitle: 'वॉइस इनपुट',
    tabVoiceSub: 'EN, ಕನ್ನಡ, हिंदी',
    tabSubsidyTitle: 'सब्सिडी',
    tabSubsidySub: 'मुद्रा, PMEGP, उद्योगिनी',
    tabCashflowTitle: 'नकदी प्रवाह',
    tabCashflowSub: '12-माह ब्रेक-ईवन',
    tabExportTitle: 'बैंक PDF',
    tabExportSub: 'प्रिंट और WhatsApp',
    tabCashflowDesc: 'मासिक आय, संचालन खर्च, सुरक्षित EMI सीमा और वह सटीक महीना देखें जब आपका व्यवसाय लाभ में आता है।',
    tabExportDesc: 'बैंक प्रबंधक के लिए तैयार विस्तृत परियोजना रिपोर्ट (PDF) डाउनलोड करें या WhatsApp पर साझा करें।',
    footerPrivacyNote: 'गोपनीयता गारंटी: आपका नाम और फोन नंबर केवल आपके ब्राउज़र में रहता है और किसी बाहरी सर्वर पर नहीं भेजा जाता।',
    footerTagline: 'ग्रामीणअर्थ AI · स्थानीय सूक्ष्म उद्यम सलाहकार',

    loginTitle: 'अपना ऋण योजना कार्यक्षेत्र खोलें',
    loginSubtitle: 'बिना खाता बनाए तुरंत शुरू करें, या ग्राम वन / CSC ऑपरेटर के रूप में साइन इन करें।',
    guestSectionTitle: 'ग्रामीण उद्यमी — त्वरित प्रवेश',
    guestSectionDesc: 'पासवर्ड या पंजीकरण की आवश्यकता नहीं। दो मिनट से कम समय में अपनी बैंक-तैयार ऋण रिपोर्ट बनाना शुरू करें।',
    guestButton: 'ग्रामीण उद्यमी के रूप में जारी रखें (तुरंत प्रवेश)',
    operatorDivider: 'या CSC / ग्राम वन केंद्रों के लिए साइन इन करें',
    operatorTitle: 'CSC / ग्राम वन ऑपरेटर पोर्टल',
    operatorDesc: 'कई ग्रामीण आवेदकों की रिपोर्ट सहेजें और प्रबंधित करें।',
    googleSignInBtn: 'Google से साइन इन करें',
    gmailSectionLabel: 'Gmail / ईमेल से साइन इन करें',
    gmailPlaceholder: 'name@gmail.com',
    passwordPlaceholder: 'पासवर्ड (कम से कम 6 अक्षर)',
    signInBtn: 'साइन इन करें',
    createAccountBtn: 'खाता बनाएं',
    switchToSignup: 'नए CSC ऑपरेटर? Gmail से खाता बनाएं',
    switchToSignin: 'पहले से Gmail खाता है? साइन इन करें',
    cscSavedReportsTitle: 'इस डिवाइस पर हालिया आवेदक रिपोर्ट',
    cscOpenReport: 'रिपोर्ट खोलें',
    authRequiredNotice: 'ऋण सलाहकार का उपयोग करने और पूरी रिपोर्ट देखने के लिए कृपया साइन इन करें या त्वरित प्रवेश चुनें।',
    signOutBtn: 'साइन आउट',

    advisorTitle: 'अपने व्यवसाय के विचार के बारे में बताएं',
    advisorSubtitle: 'अपनी भाषा में बोलने के लिए माइक दबाएं, या नीचे दिए गए विकल्प चुनें।',
    listenGuideBtn: 'गाइड सुनें',
    stopGuideBtn: 'ऑडियो रोकें',
    guideVoiceScript:
      'ग्रामीणअर्थ एआई ऋण सलाहकार में आपका स्वागत है। पहले अपने व्यवसाय का विचार बोलकर बताएं या त्वरित उदाहरण चुनें। इसके बाद नया या मौजूदा व्यवसाय, अपना जिला, ग्रामीण या शहरी क्षेत्र, शुरुआती बजट, हाथ में नकदी और श्रेणी चुनें। आपका नाम और मोबाइल नंबर केवल आपके डिवाइस पर सुरक्षित रहता है।',
    ideaLabel: 'आप कौन-सा व्यवसाय शुरू करना या बढ़ाना चाहते हैं?',
    ideaPlaceholder: 'उदाहरण: दावणगेरे में 2 इलेक्ट्रिक सिलाई मशीनों के साथ टेलरिंग और ब्लाउज सिलाई इकाई...',
    voiceStartBtn: 'बोलकर बताएं',
    voiceStopBtn: 'सुनना बंद करें',
    voiceListeningText: 'सुन रहा है... कृपया स्पष्ट बोलें',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया ऊपर टाइप करें।',
    quickIdeasLabel: 'त्वरित उदाहरण:',
    businessStageLabel: 'व्यवसाय का चरण',
    stageNewBtn: 'नया व्यवसाय (शुरुआत से)',
    stageExistingBtn: 'मौजूदा व्यवसाय बढ़ाएं',
    districtLabel: 'जिला / तालुका चुनें',
    addressSectionLabel: 'आपका पता (देश, राज्य, जिला और गांव पिनकोड)',
    countryLabel: '1. देश (Country)',
    stateLabel: '2. राज्य (State)',
    districtInputLabel: '3. जिला (District)',
    districtPlaceholder: 'जिला लिखें या चुनें',
    villageLabel: '4. गांव / कस्बा (Village)',
    villagePlaceholder: 'जैसे होन्नाली / अनागोडु',
    pincodeLabel: 'गांव पिनकोड (6 अंक)',
    pincodePlaceholder: 'जैसे 577001',
    pincodeInvalidError: 'कृपया 6 अंकों का मान्य गांव पिनकोड दर्ज करें।',
    customTalukLabel: 'या तालुका / गांव का नाम लिखें',
    customTalukPlaceholder: 'जैसे होन्नाली / न्यामती',
    areaTypeLabel: 'क्षेत्र का प्रकार (सब्सिडी के लिए)',
    areaRuralBtn: 'ग्रामीण / गांव (35% तक सब्सिडी)',
    areaUrbanBtn: 'कस्बा / शहरी क्षेत्र (25% तक सब्सिडी)',
    budgetLabel: 'शुरुआती बजट (कुल परियोजना लागत)',
    customBudgetLabel: 'या अपनी राशि दर्ज करें (₹)',
    customBudgetPlaceholder: 'जैसे 120000',
    ownContributionLabel: 'स्वयं का योगदान / हाथ में नकदी',
    ownCashLabel: 'स्वयं नकद',
    loanNeededLabel: 'अनुमानित बैंक ऋण आवश्यकता',
    categoryLabel: 'आवेदक श्रेणी (सब्सिडी गणना के लिए)',
    catWomen: 'महिला',
    catScSt: 'SC / ST',
    catObc: 'OBC',
    catGeneral: 'सामान्य (General)',
    recentYojanasTitle: 'आपकी प्रोफ़ाइल के अनुरूप हाल की सरकारी योजनाएं',
    recentYojanasSubtitle: 'आपके व्यवसाय, राज्य और श्रेणी के लिए सक्रिय केंद्र एवं राज्य सब्सिडी योजनाएं।',
    yojanaLimitLabel: 'ऋण / अनुदान सीमा',
    yojanaInterestLabel: 'ब्याज दर',
    yojanaVisitPortal: 'आधिकारिक पोर्टल',
    yojanaHubTitle: 'ताज़ा सरकारी योजनाएं और निजी व्यवसाय ऋण',
    yojanaHubSubtitle: 'वर्तमान केंद्र व राज्य सब्सिडी योजनाएं और निजी बैंक / NBFC सूक्ष्म उद्यम ऋण हर बार लाइव प्राप्त करें; नई योजना आने पर स्वतः रिफ्रेश अलर्ट मिलता है।',
    yojanaTabAll: 'सभी योजनाएं और ऋण',
    yojanaTabGovt: 'सरकारी योजनाएं',
    yojanaTabPrivate: 'निजी एवं बैंक ऋण',
    yojanaRefreshBtn: 'अभी रिफ्रेश करें',
    yojanaRefreshingBtn: 'ताज़ा अपडेट जांचे जा रहे हैं...',
    yojanaNewAlertTitle: 'नई योजना या ऋण अपडेट मिला और पेज रिफ्रेश हो गया!',
    yojanaNewBadge: 'नया',
    yojanaLiveFeedTitle: 'वर्तमान योजना और ऋण घोषणाएं (लाइव)',
    yojanaLiveFeedSub: 'आधिकारिक PIB और भारतीय MSME ऋण स्रोतों से ताज़ा जानकारी। नई योजना आने पर हर 45 सेकंड में स्वतः जांच।',
    yojanaPrivateSectionTitle: 'निजी बैंक, स्मॉल फाइनेंस और NBFC सूक्ष्म ऋण',
    yojanaPrivateSectionSub: 'सरकारी सब्सिडी योजनाओं के साथ निजी ऋणदाताओं की ब्याज दर और बिना गारंटी विकल्पों की तुलना करें।',
    yojanaOpenAdvisorBtn: 'ऋण DPR तैयार करें',
    piiTitle: 'आवेदक का नाम और फोन (केवल PDF के लिए)',
    piiPrivacyBadge: 'डिवाइस-स्तरीय गोपनीयता',
    piiPrivacyDesc: 'आपके डिवाइस पर ही रहता है—बाहरी सर्वर पर कभी नहीं भेजा जाता। अंतिम PDF प्रिंट करते समय स्थानीय रूप से जोड़ा जाता है।',
    applicantNameLabel: 'आवेदक का पूरा नाम (वैकल्पिक)',
    applicantNamePlaceholder: 'जैसे लक्ष्मीबाई के.',
    applicantPhoneLabel: 'मोबाइल नंबर (वैकल्पिक)',
    applicantPhonePlaceholder: 'जैसे 98450 12345',
    resetFormBtn: 'फ़ॉर्म रीसेट करें',
    generateBtn: 'बैंक-तैयार रिपोर्ट तैयार करें',
    generatingBtn: 'आपकी बैंक-योग्य रिपोर्ट तैयार हो रही है...',
    ideaRequiredError: 'कृपया अपने व्यवसाय के विचार का संक्षिप्त विवरण बोलें या लिखें।',
    budgetInvalidError: 'कृपया कम से कम ₹10,000 का मान्य शुरुआती बजट दर्ज करें।',

    reportHeaderLabel: 'विस्तृत परियोजना रिपोर्ट (DPR)',
    verifiedBadge: 'सत्यापित बैंक योग्य रिपोर्ट',
    applicantDetailsLabel: 'आवेदक',
    guestApplicantFallback: 'ग्रामीण सूक्ष्म उद्यमी',
    generatedOnLabel: 'रिपोर्ट तिथि',
    districtTagLabel: 'स्थान',
    addressTagLabel: 'पता',
    categoryTagLabel: 'श्रेणी',
    eligibleYojanasReportTitle: 'आपके व्यवसाय के लिए लागू हालिया सरकारी योजनाएं',
    eligibleYojanasReportSub: 'अतिरिक्त केंद्र एवं राज्य योजनाएं (2024–26) जिनका लाभ आप बैंक या CSC केंद्र में आवेदन करते समय ले सकते हैं।',
    kpiTotalCost: 'कुल परियोजना लागत',
    kpiCostSplit: 'मशीनरी + कार्यशील पूंजी',
    kpiMonthlyProfit: 'अनुमानित मासिक लाभ',
    kpiSafeEmi: 'सुरक्षित मासिक EMI',
    kpiEmiNote: '36-माह पुनर्भुगतान अनुमान',
    kpiBreakEven: 'ब्रेक-ईवन समय',
    monthsUnit: 'महीने',
    chartTitle: '12-माह अनुमानित नकदी प्रवाह और ब्रेक-ईवन',
    chartSubtitle: 'भारतीय रुपये (₹) में मासिक आय, परिचालन व्यय और संचयी शुद्ध लाभ।',
    chartLegendRevenue: 'मासिक आय',
    chartLegendExpense: 'परिचालन खर्च + EMI',
    chartLegendProfit: 'संचयी नकदी प्रवाह',
    schemeTitle: 'चयनित सरकारी योजना और सब्सिडी',
    schemeSubsidyRate: 'पात्र सब्सिडी दर',
    schemeSubsidyAmount: 'अनुमानित सब्सिडी अनुदान',
    schemeNetLoan: 'आवश्यक शुद्ध बैंक ऋण',
    schemeInterestTenure: 'अनुमानित ब्याज दर और अवधि',
    advisoryTitle: 'सरल व्यवसाय सलाह सारांश',
    marketInsightTitle: 'स्थानीय बाजार और संचालन मार्गदर्शन',
    costTableTitle: 'परियोजना लागत का मदवार विवरण',
    costItemCol: 'लागत मद',
    costTypeCol: 'वर्गीकरण',
    costAmountCol: 'राशि (₹)',
    downloadPdfBtn: 'बैंक-तैयार DPR (PDF) डाउनलोड करें',
    downloadingPdfBtn: 'PDF तैयार हो रहा है...',
    shareWhatsappBtn: 'WhatsApp पर साझा करें',
    createAnotherBtn: 'नई ऋण योजना बनाएं',
    noReportTitle: 'अभी तक कोई ऋण रिपोर्ट नहीं मिली',
    noReportDesc: 'पूरी बैंक योग्य रिपोर्ट बनाने के लिए सलाहकार पृष्ठ पर अपना व्यवसाय विचार दर्ज करें।',
    goToAdvisorBtn: 'व्यवसाय सलाहकार पर जाएं',
    auditSealTitle: 'ग्रामीणअर्थ AI — सत्यापित बैंक-योग्य DPR',
    auditSealIdLabel: 'ऑडिट ID',
    auditSealStatusLabel: 'स्थिति',
    auditSealDscrLabel: 'DSCR',
    auditSealShaLabel: 'SHA-256',
    auditSealScanHint: 'वित्तीय सटीकता और योजना अनुपालन सत्यापित करने के लिए QR स्कैन करें',
    auditSealVerifyBtn: 'लाइव सील सत्यापित करें',
    navHistory: 'रिपोर्ट इतिहास',
    termsConsentLabelPrefix: 'रिपोर्ट बनाने और PDF डाउनलोड करने की अनुमति के लिए मैं',
    termsLinkText: 'नियम एवं शर्तें',
    privacyLinkText: 'गोपनीयता नीति',
    termsConsentLabelSuffix: 'से सहमत हूँ।',
    termsRequiredError: 'आगे बढ़ने से पहले कृपया नियम एवं शर्तें और गोपनीयता नीति से सहमत हों।',
    termsGateTitle: 'नियम एवं शर्तें और गोपनीयता नीति स्वीकार करें',
    termsGateSubtitle: 'बैंक-तैयार DPR रिपोर्ट बनाने या PDF डाउनलोड/जनरेट करने से पहले कृपया हमारे नियम एवं शर्तें और गोपनीयता नीति की पुष्टि करें।',
    termsGateBullet1: 'वित्तीय अनुमान और सब्सिडी दरें बैंक मूल्यांकन के लिए मानकीकृत योजना आंकड़े हैं।',
    termsGateBullet2: 'आवेदक का नाम और मोबाइल नंबर केवल आपके डिवाइस पर सुरक्षित रहता है, सर्वर पर नहीं भेजा जाता।',
    termsGateBullet3: 'आपके पहले और बाद के रिकॉर्ड रखने के लिए आपके द्वारा बनाई गई PDF संख्या और इतिहास को ट्रैक किया जाता है।',
    termsGateAgreeBtn: 'मैं सहमत हूँ — रिपोर्ट और PDF अनुमति दें',
    termsAcceptedBadge: 'नियम व गोपनीयता स्वीकृत',
    historyTitle: 'रिपोर्ट और PDF निर्माण इतिहास',
    historySubtitle: 'अपने द्वारा बनाई गई हर बैंक-तैयार PDF (पहले और बाद की) और अपने व्यक्तिगत लॉगिन लॉग को ट्रैक करें।',
    historyTotalLabel: 'कुल बनाई गई रिपोर्ट / PDF',
    historyDownloadsLabel: 'PDF डाउनलोड',
    historyBeforeLabel: 'पहले (पिछली PDF)',
    historyAfterLabel: 'बाद में (नवीनतम PDF)',
    historyBeforeAfterTitle: 'पहले बनाम बाद की रिपोर्ट प्रगति',
    historyTimelineTitle: 'आपकी बनाई गई PDF (क्रमवार रिकॉर्ड)',
    historyLoginLogsTitle: 'मेरे लॉगिन और सत्र लॉग',
    historyLoginLogsEmpty: 'आपके खाते के लिए अभी तक कोई लॉगिन लॉग दर्ज नहीं है।',
    historyEmptyTitle: 'अभी तक कोई PDF रिकॉर्ड नहीं है',
    historyEmptyDesc: 'अपना पहले और बाद का PDF इतिहास ट्रैक करने के लिए ऋण सलाहकार में पहली रिपोर्ट बनाएं।',
    historyOpenReportBtn: 'रिपोर्ट खोलें',
    historyDownloadPdfBtn: 'PDF डाउनलोड करें',
    historyViewAllBtn: 'पूरा इतिहास देखें',
    chatbotTitle: 'ग्रामीण AI सहायक',
    chatbotSubtitle: 'ऋण, सब्सिडी या DPR के बारे में कुछ भी पूछें',
    chatbotOpenBtn: 'ग्रामीण AI से पूछें',
    chatbotPlaceholder: 'जो समझ न आया हो, यहाँ पूछें...',
    chatbotGreeting:
      'नमस्ते! मैं ग्रामीण AI हूँ। मुद्रा, PMEGP, उद्योगिनी योजनाओं, DSCR, EMI या DPR PDF बनाने के बारे में पूछें।',
    chatbotEmailBtn: 'ईमेल द्वारा पूछताछ भेजें',
    chatbotQuick1: 'DSCR क्या है और बैंक इसे क्यों जांचते हैं?',
    chatbotQuick2: 'मुद्रा या PMEGP: मेरे लिए कौन सी योजना सही है?',
    chatbotQuick3: 'नियम सहमति और PDF इतिहास कैसे काम करते हैं?',
    chatbotQuick4: 'सहायता ईमेल पर पूछताछ कैसे भेजें?',
  },
};

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'graminartha_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) as LanguageCode | null;
      if (saved === 'en' || saved === 'kn' || saved === 'hi') {
        return saved;
      }
    }
    return 'en';
  });

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
  };

  useEffect(() => {
    document.documentElement.lang = language === 'kn' ? 'kn' : language === 'hi' ? 'hi' : 'en';
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
