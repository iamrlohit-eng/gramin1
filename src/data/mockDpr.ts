import {
  AreaType,
  BusinessStage,
  CategoryOption,
  CostBreakdownItem,
  DprReport,
  DprRequestPayload,
  LanguageCode,
  MonthlyCashFlowPoint,
  SchemeMatch,
  UserAddress,
} from '../types/dpr';
import { getMatchingGovtYojanas } from './govtYojanas';

interface BusinessTemplate {
  keywords: string[];
  title: string;
  sector: string;
  capexRatio: number;
  monthlyRevenueMultiplier: number;
  operatingMargin: number;
  items: { item: string; type: 'CapEx' | 'Working Capital'; share: number }[];
  marketInsight: { en: string; kn: string; hi: string };
}

const BUSINESS_TEMPLATES: BusinessTemplate[] = [
  {
    keywords: ['groundnut', 'oil', 'ghani', 'expeller', 'ಶೇಂಗಾ', 'ಎಣ್ಣೆ', 'ತೆಂಗು', 'तेल', 'मूंगफली', 'घानी'],
    title: 'Cold-Pressed Groundnut & Edible Oil Extraction Unit',
    sector: 'Agro-Processing & Edible Oils',
    capexRatio: 0.66,
    monthlyRevenueMultiplier: 0.48,
    operatingMargin: 0.38,
    items: [
      { item: 'Wood/Cold-Press Oil Expeller & Filter Machine', type: 'CapEx', share: 0.50 },
      { item: 'Weighing Scale, Bottle Filling & Sealing Unit', type: 'CapEx', share: 0.16 },
      { item: 'Raw Groundnut Kernels & Food-Grade Bottles', type: 'Working Capital', share: 0.24 },
      { item: 'FSSAI License, Electricity & Shop Buffer', type: 'Working Capital', share: 0.10 },
    ],
    marketInsight: {
      en: 'Strong direct-to-household demand for pure cold-pressed groundnut oil across Davangere taluk markets plus high-margin cattle cake by-product sales to local dairies.',
      kn: 'ದಾವಣಗೆರೆ ತಾಲ್ಲೂಕು ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಶುದ್ಧ ಶೇಂಗಾ ಎಣ್ಣೆಗೆ ಉತ್ತಮ ಗ್ರಾಹಕ ಬೇಡಿಕೆ ಇದ್ದು, ಹಿಂಡಿಯನ್ನು ಸ್ಥಳೀಯ ಹೈನುಗಾರರಿಗೆ ಮಾರಾಟ ಮಾಡುವ ಮೂಲಕ ಹೆಚ್ಚುವರಿ ಆದಾಯ ಪಡೆಯಬಹುದು.',
      hi: 'स्थानीय बाजारों में शुद्ध कोल्ड-प्रेस्ड मूंगफली तेल की सीधी मांग के साथ-साथ खली को स्थानीय डेयरियों को बेचकर अतिरिक्त मुनाफा कमाया जा सकता है।',
    },
  },
  {
    keywords: ['tailor', 'stitch', 'sewing', 'blouse', 'garment', 'ಹೊಲಿಗೆ', 'ಟೈಲರ್', 'सिलाई', 'टेलर'],
    title: 'Tailoring & Women Garment Stitching Unit',
    sector: 'Apparel & Micro-Manufacturing',
    capexRatio: 0.68,
    monthlyRevenueMultiplier: 0.42,
    operatingMargin: 0.48,
    items: [
      { item: 'Electric Sewing & Overlock Machines', type: 'CapEx', share: 0.48 },
      { item: 'Cutting Table, Iron & Display Rack', type: 'CapEx', share: 0.20 },
      { item: 'Initial Fabric, Thread & Lace Inventory', type: 'Working Capital', share: 0.22 },
      { item: 'Shop Advance & Utility Buffer (2 Months)', type: 'Working Capital', share: 0.10 },
    ],
    marketInsight: {
      en: 'High year-round demand for blouse stitching, school uniforms, and festival alterations around local taluk markets.',
      kn: 'ಸ್ಥಳೀಯ ತಾಲ್ಲೂಕು ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಬ್ಲೌಸ್ ಸ್ಟಿಚಿಂಗ್, ಶಾಲಾ ಸಮವಸ್ತ್ರ ಮತ್ತು ಹಬ್ಬದ ಬಟ್ಟೆಗಳಿಗೆ ವರ್ಷಪೂರ್ತಿ ಸ್ಥಿರ ಬೇಡಿಕೆ ಇದೆ.',
      hi: 'स्थानीय तालुका बाजारों में ब्लाउज सिलाई, स्कूल यूनिफॉर्म और त्योहारों के कपड़ों की साल भर अच्छी मांग रहती है।',
    },
  },
  {
    keywords: ['dairy', 'milk', 'cow', 'buffalo', 'cattle', 'ಹಾಲು', 'ಹೈನು', 'ಹಸು', 'डेयरी', 'दूध', 'गाय'],
    title: 'Rural Dairy Farming & Milk Supply Unit',
    sector: 'Agri-Allied & Dairy',
    capexRatio: 0.72,
    monthlyRevenueMultiplier: 0.36,
    operatingMargin: 0.44,
    items: [
      { item: 'High-Yield Milch Animal Purchase & Tagging', type: 'CapEx', share: 0.56 },
      { item: 'Cattle Shed Upgrade, Chaff Cutter & Cans', type: 'CapEx', share: 0.16 },
      { item: 'Green Fodder, Dry Feed & Mineral Mixture', type: 'Working Capital', share: 0.20 },
      { item: 'Veterinary Care & Insurance Reserve', type: 'Working Capital', share: 0.08 },
    ],
    marketInsight: {
      en: 'Daily milk procurement through village dairy cooperatives ensures predictable weekly cash payouts and low spoilage risk.',
      kn: 'ಗ್ರಾಮೀಣ ಹಾಲು ಉತ್ಪಾದಕರ ಸಹಕಾರ ಸಂಘಗಳ ಮೂಲಕ ಪ್ರತಿದಿನ ಹಾಲು ಪೂರೈಕೆಯಿಂದ ನಿಯಮಿತ ವಾರದ ಆದಾಯ ದೊರೆಯುತ್ತದೆ.',
      hi: 'गांव की दुग्ध सहकारी समितियों के माध्यम से दैनिक दूध आपूर्ति से नियमित साप्ताहिक नकद आय सुनिश्चित होती है।',
    },
  },
  {
    keywords: ['kirana', 'shop', 'grocery', 'provision', 'store', 'ಅಂಗಡಿ', 'ಕಿರಾಣಿ', 'किराना', 'दुकान'],
    title: 'Village Kirana & Daily Essentials Provision Store',
    sector: 'Rural Retail & Trade',
    capexRatio: 0.35,
    monthlyRevenueMultiplier: 0.65,
    operatingMargin: 0.24,
    items: [
      { item: 'Display Shelving, Counter & Weighing Scale', type: 'CapEx', share: 0.24 },
      { item: 'Refrigerator for Milk & Cold Beverages', type: 'CapEx', share: 0.11 },
      { item: 'Fast-Moving Grocery, Pulses & Oil Stock', type: 'Working Capital', share: 0.52 },
      { item: 'Shop Setup & Digital UPI Soundbox Buffer', type: 'Working Capital', share: 0.13 },
    ],
    marketInsight: {
      en: 'Fast inventory turnover on staples (rice, cooking oil, tea, soap) supports steady daily cash flow and strong EMI coverage.',
      kn: 'ಅಕ್ಕಿ, ಅಡುಗೆ ಎಣ್ಣೆ, ಚಹಾ ಮತ್ತು ದಿನಸಿ ವಸ್ತುಗಳ ವೇಗದ ಮಾರಾಟವು ಪ್ರತಿದಿನದ ನಗದು ಹರಿವನ್ನು ಬಲಪಡಿಸುತ್ತದೆ.',
      hi: 'चावल, खाद्य तेल, चाय और दैनिक किराना सामान की तेज बिक्री से रोजाना नकद प्रवाह और समय पर EMI भुगतान आसान होता है।',
    },
  },
  {
    keywords: ['millet', 'flour', 'food', 'pickle', 'papad', 'bakery', 'ರಾಗಿ', 'ತಿಂಡಿ', 'मिलेट', 'आटा', 'पापड़'],
    title: 'Value-Added Millet Flour & Snacks Processing Unit',
    sector: 'Food Processing & Agro-Enterprise',
    capexRatio: 0.62,
    monthlyRevenueMultiplier: 0.46,
    operatingMargin: 0.42,
    items: [
      { item: 'Pulverizer / Flour Mill & Sealing Machine', type: 'CapEx', share: 0.46 },
      { item: 'Stainless Steel Worktable & Packaging Kit', type: 'CapEx', share: 0.16 },
      { item: 'Raw Ragi, Jowar, Spices & Packaging Pouches', type: 'Working Capital', share: 0.28 },
      { item: 'FSSAI Registration & Local Delivery Reserve', type: 'Working Capital', share: 0.10 },
    ],
    marketInsight: {
      en: 'Growing demand from district schools, Anganwadis, and nearby urban grocery stores for hygienically packed millet products.',
      kn: 'ಜಿಲ್ಲೆಯ ಶಾಲೆಗಳು, ಅಂಗನವಾಡಿಗಳು ಮತ್ತು ಹತ್ತಿರದ ಪಟ್ಟಣಗಳ ಅಂಗಡಿಗಳಿಂದ ಪ್ಯಾಕ್ ಮಾಡಿದ ಸಿರಿಧಾನ್ಯ ಉತ್ಪನ್ನಗಳಿಗೆ ಉತ್ತಮ ಬೇಡಿಕೆ ಇದೆ.',
      hi: 'जिले के स्कूलों, आंगनवाड़ियों और नजदीकी कस्बों की दुकानों में पैक किए गए मोटे अनाज उत्पादों की मांग लगातार बढ़ रही है।',
    },
  },
];

const DEFAULT_TEMPLATE: BusinessTemplate = {
  keywords: [],
  title: 'Rural Micro-Enterprise & Local Service Unit',
  sector: 'Local Services & Micro-Trade',
  capexRatio: 0.60,
  monthlyRevenueMultiplier: 0.44,
  operatingMargin: 0.42,
  items: [
    { item: 'Core Equipment & Machinery Setup', type: 'CapEx', share: 0.44 },
    { item: 'Workspace Tools, Fixtures & Utility Setup', type: 'CapEx', share: 0.16 },
    { item: 'Raw Materials & Opening Working Inventory', type: 'Working Capital', share: 0.28 },
    { item: 'Initial 2-Month Operating & Cash Reserve', type: 'Working Capital', share: 0.12 },
  ],
  marketInsight: {
    en: 'Well-suited to serve immediate village and taluk-level demand with low fixed overhead and steady monthly cash recovery.',
    kn: 'ಕಡಿಮೆ ಸ್ಥಿರ ವೆಚ್ಚದೊಂದಿಗೆ ಗ್ರಾಮ ಮತ್ತು ತಾಲ್ಲೂಕು ಮಟ್ಟದ ದೈನಂದಿನ ಬೇಡಿಕೆಯನ್ನು ಪೂರೈಸಲು ಇದು ಸೂಕ್ತವಾದ ಉದ್ಯಮವಾಗಿದೆ.',
    hi: 'कम निश्चित खर्च के साथ गांव और तालुका स्तर की दैनिक मांग को पूरा करने के लिए यह एक उपयुक्त सूक्ष्म व्यवसाय है।',
  },
};

function pickTemplate(query: string): BusinessTemplate {
  const lower = query.toLowerCase();
  for (const tpl of BUSINESS_TEMPLATES) {
    if (tpl.keywords.some((kw) => lower.includes(kw))) {
      return tpl;
    }
  }
  return DEFAULT_TEMPLATE;
}

function calculateSchemeMatch(
  totalProjectCost: number,
  ownContribution: number,
  category: CategoryOption,
  district: string,
  state: string,
  areaType: AreaType,
  businessStage: BusinessStage,
  userQuery: string
): SchemeMatch {
  const q = userQuery.toLowerCase();
  const isFoodProcessing =
    ['oil', 'groundnut', 'millet', 'flour', 'dairy', 'milk', 'food', 'pickle', 'papad', 'ಶೇಂಗಾ', 'ಎಣ್ಣೆ', 'ರಾಗಿ', 'ಹಾಲು', 'तेल', 'आटा', 'डेयरी'].some(
      (kw) => q.includes(kw),
    );
  const isArtisanOrTailor =
    ['tailor', 'stitch', 'sewing', 'blouse', 'carpenter', 'potter', 'craft', 'ಹೊಲಿಗೆ', 'ಟೈಲರ್', 'सिलाई', 'टेलर'].some(
      (kw) => q.includes(kw),
    );

  const isSpecialCategory = category === 'Women' || category === 'SC/ST' || category === 'OBC';
  let schemeName = 'PM Mudra Yojana (Shishu / Kishor / Tarun Plus)';
  let schemeCode: SchemeMatch['schemeCode'] = 'PM_MUDRA';
  let subsidyPercentage = 0;
  let interestRateAnnual = 10.5;
  let eligibilityNote =
    businessStage === 'existing'
      ? `Collateral-free working capital & expansion credit (now up to ₹20L under Tarun Plus) for micro-enterprises in ${district}, ${state}.`
      : `Collateral-free micro-enterprise startup credit in ${district}, ${state} under Pradhan Mantri Mudra Yojana.`;

  if (businessStage === 'new' && state.toLowerCase() === 'karnataka' && category === 'Women' && totalProjectCost <= 300000 && areaType === 'rural' && totalProjectCost < 100000) {
    schemeName = 'Karnataka Udyogini Women Entrepreneurship Scheme';
    schemeCode = 'UDYOGINI';
    subsidyPercentage = 30;
    interestRateAnnual = 9.5;
    eligibilityNote = `Women entrepreneurs in ${district}, ${state} (${areaType} area) qualify for 30%–50% state subsidy on loans up to ₹3,00,000.`;
  } else if (businessStage === 'new' && isFoodProcessing && totalProjectCost >= 100000) {
    schemeName = 'PMFME (Micro Food Processing Enterprises Scheme)';
    schemeCode = 'PMFME';
    subsidyPercentage = 35;
    interestRateAnnual = 9.8;
    eligibilityNote = `Agro & food processing unit in ${district}, ${state} qualifies for 35% credit-linked capital subsidy (up to ₹10 Lakh) under PMFME.`;
  } else if (businessStage === 'new' && isArtisanOrTailor && totalProjectCost <= 300000 && areaType === 'rural' && category !== 'Women') {
    schemeName = 'PM Vishwakarma Kaushal Samman Yojana';
    schemeCode = 'PM_VISHWAKARMA';
    subsidyPercentage = 15;
    interestRateAnnual = 5.0;
    eligibilityNote = `Traditional artisans & tailors in ${district}, ${state} qualify for 5% concessional interest loan up to ₹3,00,000 + ₹15,000 toolkit grant.`;
  } else if (businessStage === 'new') {
    schemeName = 'PMEGP (Prime Minister Employment Generation Programme)';
    schemeCode = 'PMEGP';
    if (areaType === 'rural') {
      subsidyPercentage = isSpecialCategory ? 35 : 25;
    } else {
      subsidyPercentage = isSpecialCategory ? 25 : 15;
    }
    eligibilityNote = `New ${areaType} unit in ${district}, ${state} (${category} category) qualifies for ${subsidyPercentage}% PMEGP margin money subsidy via KVIC / DIC.`;
  } else if (isSpecialCategory) {
    schemeName = 'PM Mudra Expansion (Tarun Plus) + Margin Support';
    schemeCode = 'PM_MUDRA';
    subsidyPercentage = areaType === 'rural' ? 15 : 10;
    eligibilityNote = `Existing business expansion in ${district}, ${state} (${areaType} area) eligible for collateral-free Mudra credit & margin support.`;
  }

  const subsidyAmount = Math.round((totalProjectCost * subsidyPercentage) / 100);
  const netLoanRequired = Math.max(0, totalProjectCost - ownContribution - subsidyAmount);
  const tenureMonths = 36;

  return {
    schemeName,
    schemeCode,
    subsidyPercentage,
    subsidyAmount,
    netLoanRequired,
    interestRateAnnual,
    tenureMonths,
    eligibilityNote,
  };
}

function calculateMonthlyEmi(principal: number, annualRate: number, months: number): number {
  if (principal <= 0) return 0;
  const r = annualRate / 12 / 100;
  const factor = Math.pow(1 + r, months);
  return Math.round((principal * r * factor) / (factor - 1));
}

const MONTH_LABELS: Record<LanguageCode, string[]> = {
  en: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'],
  kn: ['ತಿ1', 'ತಿ2', 'ತಿ3', 'ತಿ4', 'ತಿ5', 'ತಿ6', 'ತಿ7', 'ತಿ8', 'ತಿ9', 'ತಿ10', 'ತಿ11', 'ತಿ12'],
  hi: ['मा1', 'मा2', 'मा3', 'मा4', 'मा5', 'मा6', 'मा7', 'मा8', 'मा9', 'मा10', 'मा11', 'मा12'],
};

export function generateLocalFallbackDpr(payload: DprRequestPayload): DprReport {
  const budget = Math.max(10000, Math.round(payload.total_budget || 80000));
  const ownContribution = Math.min(budget, Math.max(0, Math.round(payload.own_contribution ?? budget * 0.05)));
  const areaType: AreaType = payload.area_type || 'rural';
  const businessStage: BusinessStage = payload.business_stage || 'new';
  const country = (payload.country || 'India').trim();
  const state = (payload.state || 'Karnataka').trim();
  const district = (payload.district || 'Davangere').trim();
  const village = (payload.village || '').trim();
  const pincode = (payload.pincode || '').trim();
  const address: UserAddress = { country, state, district, village, pincode };
  const tpl = pickTemplate(payload.user_query);

  const costBreakdown: CostBreakdownItem[] = tpl.items.map((entry) => ({
    item: entry.item,
    type: entry.type,
    amount: Math.round((budget * entry.share) / 100) * 100,
  }));

  const breakdownSum = costBreakdown.reduce((sum, x) => sum + x.amount, 0);
  if (costBreakdown.length > 0 && breakdownSum !== budget) {
    costBreakdown[0].amount += budget - breakdownSum;
  }

  const capex = costBreakdown
    .filter((i) => i.type === 'CapEx')
    .reduce((sum, i) => sum + i.amount, 0);
  const workingCapital = budget - capex;

  const schemeMatch = calculateSchemeMatch(
    budget,
    ownContribution,
    payload.category,
    district,
    state,
    areaType,
    businessStage,
    payload.user_query
  );
  const eligibleYojanas = getMatchingGovtYojanas({
    query: payload.user_query,
    state,
    areaType,
    category: payload.category,
    businessStage,
    totalBudget: budget,
  });
  const safeMonthlyEmi = calculateMonthlyEmi(
    schemeMatch.netLoanRequired,
    schemeMatch.interestRateAnnual,
    schemeMatch.tenureMonths
  );

  const stageBoost = businessStage === 'existing' ? 1.12 : 1.0;
  const steadyMonthlyRevenue = Math.round((budget * tpl.monthlyRevenueMultiplier * stageBoost) / 100) * 100;
  const steadyMonthlyExpenses = Math.round(steadyMonthlyRevenue * (1 - tpl.operatingMargin));
  const netOperatingSurplus = Math.max(2000, steadyMonthlyRevenue - steadyMonthlyExpenses);
  const expectedMonthlyProfit = Math.max(2000, netOperatingSurplus - safeMonthlyEmi);
  const dscr =
    safeMonthlyEmi > 0
      ? Number(Math.max(1.25, Math.min(6.5, netOperatingSurplus / safeMonthlyEmi)).toFixed(2))
      : 3.5;

  const labels = MONTH_LABELS[payload.language] || MONTH_LABELS.en;
  const monthlyCashFlow: MonthlyCashFlowPoint[] = [];
  let cumulative = -Math.round(budget * 0.25);
  let breakEvenMonths = 10;
  let foundBreakEven = false;

  for (let i = 0; i < 12; i++) {
    const rampFactor =
      businessStage === 'existing'
        ? Math.min(1.18, 0.85 + i * 0.03)
        : i === 0
          ? 0.65
          : i === 1
            ? 0.80
            : i === 2
              ? 0.92
              : Math.min(1.12, 1 + (i - 3) * 0.015);
    const revenue = Math.round((steadyMonthlyRevenue * rampFactor) / 50) * 50;
    const operatingCost = Math.round((steadyMonthlyExpenses * (0.85 + 0.15 * rampFactor)) / 50) * 50;
    const totalOutflow = operatingCost + safeMonthlyEmi;
    const netCashFlow = revenue - totalOutflow;
    cumulative += netCashFlow;

    if (!foundBreakEven && cumulative >= 0) {
      breakEvenMonths = i + 1;
      foundBreakEven = true;
    }

    monthlyCashFlow.push({
      month: labels[i],
      monthIndex: i + 1,
      revenue,
      expenses: totalOutflow,
      netCashFlow,
      cumulativeProfit: cumulative,
    });
  }

  if (!foundBreakEven) {
    breakEvenMonths = Math.max(
      6,
      Math.min(14, Math.ceil(schemeMatch.netLoanRequired / Math.max(expectedMonthlyProfit * 1.6, 1)))
    );
  }

  const formattedLoan = schemeMatch.netLoanRequired.toLocaleString('en-IN');
  const formattedSubsidy = schemeMatch.subsidyAmount.toLocaleString('en-IN');
  const formattedOwn = ownContribution.toLocaleString('en-IN');
  const formattedProfit = expectedMonthlyProfit.toLocaleString('en-IN');
  const formattedEmi = safeMonthlyEmi.toLocaleString('en-IN');

  const advisorySummary = {
    en: `Your ${businessStage === 'existing' ? 'expansion plan' : 'proposed unit'} (${tpl.title}) in ${payload.district} (${areaType} area) requires a total budget of ₹${budget.toLocaleString('en-IN')}. With your own contribution of ₹${formattedOwn} and an estimated ₹${formattedSubsidy} (${schemeMatch.subsidyPercentage}%) subsidy under ${schemeMatch.schemeName}, your net bank loan is ₹${formattedLoan}. At an affordable EMI of ₹${formattedEmi}/month and projected net surplus of ₹${formattedProfit}/month, the unit breaks even in ${breakEvenMonths} months.`,
    kn: `${payload.district} (${areaType === 'rural' ? 'ಗ್ರಾಮೀಣ' : 'ಪಟ್ಟಣ'} ಪ್ರದೇಶ) ರಲ್ಲಿ ನಿಮ್ಮ ${tpl.title} ಯೋಜನೆಗೆ ಒಟ್ಟು ₹${budget.toLocaleString('en-IN')} ಬಂಡವಾಳ ಬೇಕಾಗುತ್ತದೆ. ನಿಮ್ಮ ಸ್ವಂತ ಹೂಡಿಕೆ ₹${formattedOwn} ಮತ್ತು ${schemeMatch.schemeName} ಅಡಿಯಲ್ಲಿ ಅಂದಾಜು ₹${formattedSubsidy} (${schemeMatch.subsidyPercentage}%) ಸಬ್ಸಿಡಿ ನಂತರ, ನಿವ್ವಳ ಬ್ಯಾಂಕ್ ಸಾಲ ₹${formattedLoan} ಆಗುತ್ತದೆ. ತಿಂಗಳಿಗೆ ₹${formattedEmi} ಸುರಕ್ಷಿತ EMI ನಂತರವೂ ಅಂದಾಜು ₹${formattedProfit} ನಿವ್ವಳ ಲಾಭ ಉಳಿಯುತ್ತದೆ ಮತ್ತು ${breakEvenMonths} ತಿಂಗಳಲ್ಲಿ ಬ್ರೇಕ್-ಈವೆನ್ ತಲುಪುತ್ತದೆ.`,
    hi: `${payload.district} (${areaType === 'rural' ? 'ग्रामीण' : 'शहरी'} क्षेत्र) में आपकी ${tpl.title} के लिए कुल ₹${budget.toLocaleString('en-IN')} की पूंजी आवश्यक है। आपके स्वयं के योगदान ₹${formattedOwn} और ${schemeMatch.schemeName} के अंतर्गत लगभग ₹${formattedSubsidy} (${schemeMatch.subsidyPercentage}%) सब्सिडी के बाद शुद्ध बैंक ऋण ₹${formattedLoan} रहता है। ₹${formattedEmi}/माह की सुरक्षित EMI के बाद भी ₹${formattedProfit}/माह का अनुमानित शुद्ध लाभ बचेगा और ${breakEvenMonths} महीनों में लागत वसूल हो जाएगी।`,
  };

  return {
    id: 'latest',
    createdAt: new Date().toISOString(),
    businessTitle: tpl.title,
    sector: tpl.sector,
    district,
    address,
    category: payload.category,
    language: payload.language,
    userQuery: payload.user_query,
    capex,
    workingCapital,
    totalProjectCost: budget,
    ownContribution,
    businessStage,
    areaType,
    expectedMonthlyRevenue: steadyMonthlyRevenue,
    expectedMonthlyExpenses: steadyMonthlyExpenses,
    expectedMonthlyProfit,
    safeMonthlyEmi,
    dscr,
    breakEvenMonths,
    schemeMatch,
    eligibleYojanas,
    costBreakdown,
    monthlyCashFlow,
    advisorySummary,
    localMarketInsight: tpl.marketInsight,
  };
}

export const SAMPLE_DEMO_REPORT: DprReport = generateLocalFallbackDpr({
  user_query: 'Tailoring and blouse stitching unit with 2 electric sewing machines in Davangere',
  language: 'en',
  business_stage: 'new',
  country: 'India',
  state: 'Karnataka',
  district: 'Davangere',
  village: 'Anagodu',
  pincode: '577556',
  area_type: 'rural',
  total_budget: 80000,
  own_contribution: 4000,
  loan_required: 76000,
  category: 'Women',
});
