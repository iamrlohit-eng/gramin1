import { AreaType, BusinessStage, CategoryOption, GovtYojanaInfo, PrivateLoanInfo } from '../types/dpr';

export const COUNTRIES: string[] = ['India'];

export const INDIAN_STATES: string[] = [
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Maharashtra',
  'Kerala',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Bihar',
  'Odisha',
  'West Bengal',
  'Assam',
  'Punjab',
  'Haryana',
  'Jharkhand',
  'Chhattisgarh',
  'Uttarakhand',
  'Himachal Pradesh',
  'Goa',
  'Delhi',
];

export const STATE_DISTRICT_PRESETS: Record<string, string[]> = {
  Karnataka: ['Davangere', 'Harihar', 'Channagiri', 'Jagalur'],
  Maharashtra: ['Pune', 'Nashik', 'Kolhapur', 'Nagpur'],
  'Tamil Nadu': ['Coimbatore', 'Madurai', 'Salem', 'Erode'],
  'Andhra Pradesh': ['Guntur', 'Anantapur', 'Kurnool', 'Vijayawada'],
  Telangana: ['Warangal', 'Nizamabad', 'Karimnagar', 'Khammam'],
  'Uttar Pradesh': ['Lucknow', 'Varanasi', 'Agra', 'Gorakhpur'],
};

export const RECENT_GOVT_YOJANAS: GovtYojanaInfo[] = [
  {
    code: 'PM_VISHWAKARMA',
    badge: 'PM Vishwakarma (Active 2024–26)',
    scope: 'Central',
    name: {
      en: 'PM Vishwakarma Kaushal Samman Yojana',
      kn: 'ಪಿಎಂ ವಿಶ್ವಕರ್ಮ ಕೌಶಲ್ಯ ಸಮ್ಮಾನ್ ಯೋಜನೆ',
      hi: 'पीएम विश्वकर्मा कौशल सम्मान योजना',
    },
    ministry: {
      en: 'Ministry of MSME, Govt. of India',
      kn: 'ಸೂಕ್ಷ್ಮ, ಸಣ್ಣ ಮತ್ತು ಮಧ್ಯಮ ಉದ್ಯಮ ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ',
      hi: 'सूक्ष्म, लघु एवं मध्यम उद्यम मंत्रालय, भारत सरकार',
    },
    subsidyOrBenefit: {
      en: '5% Concessional Interest + ₹15,000 Toolkit Grant + ₹500/day Training Stipend',
      kn: '5% ರಿಯಾಯಿತಿ ಬಡ್ಡಿ + ₹15,000 ಟೂಲ್‌ಕಿಟ್ ಅನುದಾನ + ₹500/ದಿನ ತರಬೇತಿ ಭತ್ಯೆ',
      hi: '5% रियायती ब्याज + ₹15,000 टूलकिट अनुदान + ₹500/दिन प्रशिक्षण भत्ता',
    },
    maxLoanLimit: '₹3,00,000 (₹1L + ₹2L)',
    interestRate: '5.0% p.a.',
    eligibilitySummary: {
      en: 'Collateral-free credit for traditional artisans, tailors (Darzi), carpenters, blacksmiths, potters, cobblers, and rural craftspeople.',
      kn: 'ಟೈಲರ್‌ಗಳು (ದರ್ಜಿ), ಬಡಗಿಗಳು, ಕುಂಬಾರರು, ಕಮ್ಮಾರರು ಮತ್ತು ಗ್ರಾಮೀಣ ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ಗ್ಯಾರಂಟಿ ರಹಿತ ಸಾಲ.',
      hi: 'दर्जी (टेलर), बढ़ई, लोहार, कुम्हार, मोची और ग्रामीण कारीगरों के लिए बिना गारंटी का ऋण।',
    },
    portalUrl: 'https://pmvishwakarma.gov.in',
  },
  {
    code: 'PMFME',
    badge: 'PMFME Food Processing (2024–26)',
    scope: 'Central',
    name: {
      en: 'PM Formalisation of Micro Food Processing Enterprises (PMFME)',
      kn: 'ಪಿಎಂ ಸೂಕ್ಷ್ಮ ಆಹಾರ ಸಂಸ್ಕರಣಾ ಉದ್ಯಮಗಳ ಯೋಜನೆ (PMFME)',
      hi: 'पीएम सूक्ष्म खाद्य प्रसंस्करण उद्यम औपचारिकीकरण योजना (PMFME)',
    },
    ministry: {
      en: 'Ministry of Food Processing Industries',
      kn: 'ಆಹಾರ ಸಂಸ್ಕರಣಾ ಕೈಗಾರಿಕಾ ಸಚಿವಾಲಯ',
      hi: 'खाद्य प्रसंस्करण उद्योग मंत्रालय',
    },
    subsidyOrBenefit: {
      en: '35% Credit-Linked Capital Subsidy (Up to ₹10 Lakh per unit)',
      kn: '35% ಬಂಡವಾಳ ಸಬ್ಸಿಡಿ (ಪ್ರತಿ ಘಟಕಕ್ಕೆ ₹10 ಲಕ್ಷದವರೆಗೆ)',
      hi: '35% क्रेडिट-लिंक्ड पूंजीगत सब्सिडी (प्रति इकाई ₹10 लाख तक)',
    },
    maxLoanLimit: 'Up to ₹10,00,000 Subsidy',
    interestRate: '9.5% – 10.5% p.a.',
    eligibilitySummary: {
      en: 'Ideal for cold-pressed groundnut oil mills, millet flour units, dairy/paneer processing, masala, papad, and pickle enterprises.',
      kn: 'ಶೇಂಗಾ ಎಣ್ಣೆ ಗಾಣ, ಸಿರಿಧಾನ್ಯ ಹಿಟ್ಟಿನ ಗಿರಣಿ, ಹೈನುಗಾರಿಕೆ ಉತ್ಪನ್ನಗಳು, ಹಪ್ಪಳ ಮತ್ತು ಉಪ್ಪಿನಕಾಯಿ ಘಟಕಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
      hi: 'कोल्ड-प्रेस्ड मूंगफली तेल मिल, मिलेट आटा चक्की, डेयरी प्रसंस्करण, मसाला, पापड़ और अचार इकाइयों के लिए सर्वोत्तम।',
    },
    portalUrl: 'https://pmfme.mofpi.gov.in',
  },
  {
    code: 'PMEGP',
    badge: 'PMEGP Margin Subsidy (Active)',
    scope: 'Central',
    name: {
      en: 'Prime Minister Employment Generation Programme (PMEGP)',
      kn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಉದ್ಯೋಗ ಸೃಜನ ಯೋಜನೆ (PMEGP)',
      hi: 'प्रधानमंत्री रोजगार सृजन कार्यक्रम (PMEGP)',
    },
    ministry: {
      en: 'KVIC / Ministry of MSME',
      kn: 'ಕೆವಿಐಸಿ / ಎಂಎಸ್‌ಎಂಇ ಸಚಿವಾಲಯ',
      hi: 'खादी और ग्रामोद्योग आयोग (KVIC)',
    },
    subsidyOrBenefit: {
      en: '25%–35% Subsidy in Rural Areas (15%–25% in Urban Areas)',
      kn: 'ಗ್ರಾಮೀಣ ಪ್ರದೇಶದಲ್ಲಿ 25%–35% ಸಬ್ಸಿಡಿ (ಪಟ್ಟಣದಲ್ಲಿ 15%–25%)',
      hi: 'ग्रामीण क्षेत्रों में 25%–35% सब्सिडी (शहरी क्षेत्रों में 15%–25%)',
    },
    maxLoanLimit: '₹50L Mfg / ₹20L Service',
    interestRate: '10.0% – 11.0% p.a.',
    eligibilitySummary: {
      en: 'Back-ended capital subsidy for new manufacturing & rural service startups; 35% grant for Women, SC/ST, OBC in village areas.',
      kn: 'ಹೊಸ ಉತ್ಪಾದನೆ ಮತ್ತು ಸೇವಾ ಉದ್ಯಮಗಳಿಗೆ ಬಂಡವಾಳ ಸಬ್ಸಿಡಿ; ಗ್ರಾಮೀಣ ಮಹಿಳೆಯರು, SC/ST, OBC ವರ್ಗಕ್ಕೆ 35% ಸಬ್ಸಿಡಿ.',
      hi: 'नए विनिर्माण और सेवा उद्यमों के लिए सब्सिडी; ग्रामीण क्षेत्रों में महिला, SC/ST और OBC को 35% अनुदान।',
    },
    portalUrl: 'https://www.kviconline.gov.in/pmegpeportal',
  },
  {
    code: 'PM_MUDRA',
    badge: 'Mudra Tarun Plus (Budget 2024–25)',
    scope: 'Central',
    name: {
      en: 'Pradhan Mantri Mudra Yojana (Shishu, Kishor, Tarun & Tarun Plus)',
      kn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಮುದ್ರಾ ಯೋಜನೆ (ಶಿಶು, ಕಿಶೋರ್, ತರುಣ್ ಪ್ಲಸ್)',
      hi: 'प्रधानमंत्री मुद्रा योजना (शिशु, किशोर, तरुण और तरुण प्लस)',
    },
    ministry: {
      en: 'Ministry of Finance, Govt. of India',
      kn: 'ಹಣಕಾಸು ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ',
      hi: 'वित्त मंत्रालय, भारत सरकार',
    },
    subsidyOrBenefit: {
      en: 'Collateral-free loans enhanced up to ₹20 Lakh (Tarun Plus category)',
      kn: 'ಗ್ಯಾರಂಟಿ ಇಲ್ಲದೆ ₹20 ಲಕ್ಷದವರೆಗೆ ವಿಸ್ತೃತ ಸಾಲ ಸೌಲಭ್ಯ',
      hi: 'बिना किसी गारंटी के ₹20 लाख तक बढ़ा हुआ व्यवसाय ऋण (तरुण प्लस)',
    },
    maxLoanLimit: '₹50,000 – ₹20,00,000',
    interestRate: '9.5% – 11.5% p.a.',
    eligibilitySummary: {
      en: 'Covers kirana shops, tailoring, small dairy, trading & business expansions with Mudra RuPay working capital card.',
      kn: 'ಕಿರಾಣಿ ಅಂಗಡಿ, ಟೈಲರಿಂಗ್, ಸಣ್ಣ ಹೈನುಗಾರಿಕೆ ಮತ್ತು ವ್ಯಾಪಾರ ವಿಸ್ತರಣೆಗೆ ತ್ವರಿತ ಬ್ಯಾಂಕ್ ಸಾಲ.',
      hi: 'किराना दुकान, सिलाई, डेयरी और मौजूदा व्यवसाय विस्तार के लिए बिना गारंटी का त्वरित बैंक ऋण।',
    },
    portalUrl: 'https://www.udyamimitra.in',
  },
  {
    code: 'LAKHPATI_DIDI',
    badge: 'Lakhpati Didi / DAY-NRLM',
    scope: 'Central',
    name: {
      en: 'Lakhpati Didi & DAY-NRLM Women SHG Enterprise Loan',
      kn: 'ಲಖ್‌ಪತಿ ದೀದಿ ಮತ್ತು ಸಂಜೀವಿನಿ ಸ್ವಸಹಾಯ ಸಂಘ ಸಾಲ ಯೋಜನೆ',
      hi: 'लखपति दीदी और DAY-NRLM महिला SHG उद्यम ऋण',
    },
    ministry: {
      en: 'Ministry of Rural Development',
      kn: 'ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಸಚಿವಾಲಯ',
      hi: 'ग्रामीण विकास मंत्रालय',
    },
    subsidyOrBenefit: {
      en: '7% Interest Subvention (Extra 3% rebate on timely SHG repayment)',
      kn: '7% ಬಡ್ಡಿ ರಿಯಾಯಿತಿ (ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಮರುಪಾವತಿಗೆ 3% ಹೆಚ್ಚುವರಿ ರಿಯಾಯಿತಿ)',
      hi: '7% ब्याज अनुदान (समय पर चुकौती पर 3% अतिरिक्त ब्याज छूट)',
    },
    maxLoanLimit: '₹1,00,000 – ₹5,00,000',
    interestRate: '4.0% – 7.0% effective',
    eligibilitySummary: {
      en: 'Supports rural women in Self-Help Groups (SHGs) to build sustainable micro-businesses earning ₹1 Lakh+ annually.',
      kn: 'ಸ್ವಸಹಾಯ ಸಂಘಗಳ (SHG) ಗ್ರಾಮೀಣ ಮಹಿಳೆಯರು ವಾರ್ಷಿಕ ₹1 ಲಕ್ಷಕ್ಕೂ ಹೆಚ್ಚು ಆದಾಯ ಗಳಿಸಲು ವಿಶೇಷ ಬೆಂಬಲ.',
      hi: 'ग्रामीण स्वयं सहायता समूहों (SHG) की महिलाओं को सालाना ₹1 लाख+ आय वाले सूक्ष्म उद्यम शुरू करने में मदद।',
    },
    portalUrl: 'https://nrlm.gov.in',
  },
  {
    code: 'UDYOGINI',
    badge: 'Karnataka State Scheme',
    scope: 'State',
    stateFocus: 'Karnataka',
    name: {
      en: 'Karnataka Udyogini Women Entrepreneurship Scheme',
      kn: 'ಕರ್ನಾಟಕ ಉದ್ಯೋಗಿನಿ ಮಹಿಳಾ ಉದ್ಯಮಶೀಲತಾ ಯೋಜನೆ',
      hi: 'कर्नाटक उद्योगिनी महिला उद्यमिता योजना',
    },
    ministry: {
      en: 'KSWDC, Govt. of Karnataka',
      kn: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಮಹಿಳಾ ಅಭಿವೃದ್ಧಿ ನಿಗಮ',
      hi: 'कर्नाटक राज्य महिला विकास निगम',
    },
    subsidyOrBenefit: {
      en: '30% Subsidy (General/OBC) & up to 50% Subsidy (SC/ST) up to ₹3 Lakh',
      kn: 'ಸಾಮಾನ್ಯ/OBC ವರ್ಗಕ್ಕೆ 30% ಮತ್ತು SC/ST ಮಹಿಳೆಯರಿಗೆ 50% ವರೆಗೆ ಸಬ್ಸಿಡಿ',
      hi: 'सामान्य/OBC को 30% और SC/ST महिलाओं को ₹3 लाख तक 50% सब्सिडी',
    },
    maxLoanLimit: '₹3,00,000',
    interestRate: '9.0% – 10.0% p.a.',
    eligibilitySummary: {
      en: 'Dedicated Karnataka subsidy loan for women aged 18–55 starting retail, tailoring, dairy, flour mill, or service enterprises.',
      kn: '18–55 ವರ್ಷದೊಳಗಿನ ಕರ್ನಾಟಕದ ಮಹಿಳೆಯರು ವ್ಯಾಪಾರ, ಟೈಲರಿಂಗ್, ಹೈನುಗಾರಿಕೆ ಅಥವಾ ಸೇವಾ ಘಟಕ ಆರಂಭಿಸಲು ವಿಶೇಷ ಸಬ್ಸಿಡಿ.',
      hi: 'कर्नाटक की 18–55 वर्ष की महिलाओं को सिलाई, डेयरी, दुकान या सेवा व्यवसाय शुरू करने के लिए विशेष राज्य सब्सिडी।',
    },
    portalUrl: 'https://kswdc.karnataka.gov.in',
  },
];

export const PRIVATE_LOAN_OFFERS: PrivateLoanInfo[] = [
  {
    code: 'HDFC_MICRO_MSE',
    lenderName: 'HDFC Bank',
    badge: 'Private Bank · MSME / Rural',
    lenderType: 'Private Bank',
    productName: {
      en: 'HDFC Bank Business Growth & Parivartan Micro-Enterprise Loan',
      kn: 'ಎಚ್‌ಡಿಎಫ್‌ಸಿ ಬ್ಯಾಂಕ್ ಬಿಸಿನೆಸ್ ಗ್ರೋತ್ ಮತ್ತು ಗ್ರಾಮೀಣ ಸಣ್ಣ ಉದ್ಯಮ ಸಾಲ',
      hi: 'HDFC बैंक बिजनेस ग्रोथ और ग्रामीण सूक्ष्म उद्यम ऋण',
    },
    interestRate: '10.75% – 14.50% p.a.',
    loanAmountRange: '₹50,000 – ₹40,00,000',
    tenureRange: '12 – 48 Months',
    collateralPolicy: {
      en: 'Collateral-free under CGTMSE / Mudra for eligible micro-units; minimal documentation with Aadhaar, PAN & 6-month bank statement.',
      kn: 'ಅರ್ಹ ಸಣ್ಣ ಘಟಕಗಳಿಗೆ CGTMSE / ಮುದ್ರಾ ಅಡಿಯಲ್ಲಿ ಗ್ಯಾರಂಟಿ ರಹಿತ ಸಾಲ; ಆಧಾರ್, ಪ್ಯಾನ್ ಮತ್ತು 6 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಸಾಕು.',
      hi: 'पात्र सूक्ष्म इकाइयों के लिए CGTMSE / मुद्रा के अंतर्गत बिना गारंटी ऋण; आधार, पैन और 6 माह के बैंक स्टेटमेंट से त्वरित प्रक्रिया।',
    },
    bestFor: {
      en: 'Established kirana stores, tailoring workshops, dairy & food processing units expanding equipment or working capital.',
      kn: 'ಕಿರಾಣಿ ಅಂಗಡಿಗಳು, ಟೈಲರಿಂಗ್ ಘಟಕಗಳು, ಹೈನುಗಾರಿಕೆ ಮತ್ತು ಆಹಾರ ಸಂಸ್ಕರಣಾ ಘಟಕಗಳ ವಿಸ್ತರಣೆಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
      hi: 'किराना स्टोर, सिलाई कार्यशालाएं, डेयरी और खाद्य प्रसंस्करण इकाइयों के विस्तार और कार्यशील पूंजी के लिए उपयुक्त।',
    },
    portalUrl: 'https://www.hdfcbank.com/personal/borrow/popular-loans/business-loan',
  },
  {
    code: 'ICICI_MSME_RURAL',
    lenderName: 'ICICI Bank',
    badge: 'Private Bank · Digital MSME',
    lenderType: 'Private Bank',
    productName: {
      en: 'ICICI Bank InstaBIZ MSME & Rural Self-Employed Term Loan',
      kn: 'ಐಸಿಐಸಿಐ ಬ್ಯಾಂಕ್ ಇನ್‌ಸ್ಟಾಬಿಜ್ ಎಂಎಸ್‌ಎಂಇ ಮತ್ತು ಗ್ರಾಮೀಣ ಸ್ವಯಂ ಉದ್ಯೋಗ ಸಾಲ',
      hi: 'ICICI बैंक इंस्टाबिज MSME और ग्रामीण स्वरोजगार टर्म लोन',
    },
    interestRate: '11.25% – 15.00% p.a.',
    loanAmountRange: '₹1,00,000 – ₹50,00,000',
    tenureRange: '12 – 60 Months',
    collateralPolicy: {
      en: 'Unsecured working capital & machinery loans via GST/UPI cashflow assessment or Mudra guarantee.',
      kn: 'GST/UPI ವಹಿವಾಟು ಆಧಾರದ ಮೇಲೆ ಅಥವಾ ಮುದ್ರಾ ಗ್ಯಾರಂಟಿ ಮೂಲಕ ಗ್ಯಾರಂಟಿ ರಹಿತ ದುಡಿಯುವ ಬಂಡವಾಳ ಮತ್ತು ಯಂತ್ರೋಪಕರಣ ಸಾಲ.',
      hi: 'GST/UPI नकदी प्रवाह या मुद्रा गारंटी के आधार पर बिना किसी जमानत के मशीनरी और कार्यशील पूंजी ऋण।',
    },
    bestFor: {
      en: 'Agro-traders, cold-pressed oil mills, flour mills, and retail units with digital UPI/QR sales records.',
      kn: 'ಡಿಜಿಟಲ್ UPI/QR ಮಾರಾಟ ದಾಖಲೆ ಹೊಂದಿರುವ ಕೃಷಿ-ವ್ಯಾಪಾರಿಗಳು, ಎಣ್ಣೆ ಗಾಣ ಮತ್ತು ಹಿಟ್ಟಿನ ಗಿರಣಿಗಳಿಗೆ ಉತ್ತಮ.',
      hi: 'डिजिटल UPI/QR बिक्री रिकॉर्ड वाले कृषि-व्यापारियों, तेल मिलों, आटा चक्की और खुदरा दुकानों के लिए बेहतरीन।',
    },
    portalUrl: 'https://www.icicibank.com/business-banking/loans/business-loan',
  },
  {
    code: 'AXIS_MICRO_ENTERPRISE',
    lenderName: 'Axis Bank',
    badge: 'Private Bank · Bharat Banking',
    lenderType: 'Private Bank',
    productName: {
      en: 'Axis Bank Bharat Micro-Enterprise & Rural Livelihood Loan',
      kn: 'ಆಕ್ಸಿಸ್ ಬ್ಯಾಂಕ್ ಭಾರತ್ ಸಣ್ಣ ಉದ್ಯಮ ಮತ್ತು ಗ್ರಾಮೀಣ ಜೀವನೋಪಾಯ ಸಾಲ',
      hi: 'एक्सिस बैंक भारत सूक्ष्म उद्यम और ग्रामीण आजीविका ऋण',
    },
    interestRate: '11.00% – 15.25% p.a.',
    loanAmountRange: '₹25,000 – ₹10,00,000',
    tenureRange: '12 – 36 Months',
    collateralPolicy: {
      en: 'Collateral-free micro-enterprise loans backed by Axis Bharat CSC/BC network across semi-urban & rural taluks.',
      kn: 'ಗ್ರಾಮೀಣ ಮತ್ತು ಅರೆ-ನಗರ ತಾಲ್ಲೂಕುಗಳಲ್ಲಿ ಆಕ್ಸಿಸ್ ಭಾರತ್ CSC/BC ಜಾಲದ ಮೂಲಕ ಗ್ಯಾರಂಟಿ ರಹಿತ ಸಣ್ಣ ಉದ್ಯಮ ಸಾಲ.',
      hi: 'ग्रामीण और अर्ध-शहरी तालुकाओं में एक्सिस भारत CSC/BC नेटवर्क के माध्यम से बिना गारंटी का सूक्ष्म उद्यम ऋण।',
    },
    bestFor: {
      en: 'Women-led SHG micro-units, rural artisans, dairy farmers, and village service centres.',
      kn: 'ಮಹಿಳಾ ಸ್ವಸಹಾಯ ಸಂಘಗಳು, ಗ್ರಾಮೀಣ ಕುಶಲಕರ್ಮಿಗಳು, ಹೈನುಗಾರರು ಮತ್ತು ಗ್ರಾಮ ಸೇವಾ ಕೇಂದ್ರಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
      hi: 'महिला SHG इकाइयों, ग्रामीण कारीगरों, डेयरी किसानों और ग्राम सेवा केंद्रों के लिए विशेष रूप से उपयुक्त।',
    },
    portalUrl: 'https://www.axisbank.com/business-banking/loans/business-loan',
  },
  {
    code: 'UJJIVAN_SFB_MSE',
    lenderName: 'Ujjivan Small Finance Bank',
    badge: 'Small Finance Bank · Micro-Credit',
    lenderType: 'Small Finance Bank',
    productName: {
      en: 'Ujjivan SFB Micro & Small Enterprise (MSE) & Group Business Loan',
      kn: 'ಉಜ್ಜೀವನ್ ಸ್ಮಾಲ್ ಫೈನಾನ್ಸ್ ಬ್ಯಾಂಕ್ ಸೂಕ್ಷ್ಮ ಉದ್ಯಮ (MSE) ಮತ್ತು ಗುಂಪು ವ್ಯಾಪಾರ ಸಾಲ',
      hi: 'उज्जीवन स्मॉल फाइनेंस बैंक सूक्ष्म उद्यम (MSE) और समूह व्यापार ऋण',
    },
    interestRate: '12.50% – 19.50% p.a.',
    loanAmountRange: '₹25,000 – ₹15,00,000',
    tenureRange: '12 – 48 Months',
    collateralPolicy: {
      en: 'Doorstep KYC & Joint Liability Group (JLG) or individual micro-business appraisal with fast 3–5 day disbursal.',
      kn: 'ಮನೆ ಬಾಗಿಲಿಗೆ KYC ಸೇವೆ ಹಾಗೂ 3–5 ದಿನಗಳಲ್ಲಿ ತ್ವರಿತವಾಗಿ ಬಿಡುಗಡೆಯಾಗುವ ವೈಯಕ್ತಿಕ ಅಥವಾ JLG ಸಾಲ.',
      hi: 'डोरस्टेप KYC और जॉइंट लायबिलिटी ग्रुप (JLG) या व्यक्तिगत सूक्ष्म व्यवसाय ऋण, 3–5 दिनों में त्वरित वितरण।',
    },
    bestFor: {
      en: 'First-time village entrepreneurs, women tailors, vegetable/dairy vendors, and small workshops without formal ITR.',
      kn: 'ITR ಇಲ್ಲದ ಮೊದಲ ಬಾರಿ ಗ್ರಾಮೀಣ ಉದ್ಯಮಿಗಳು, ಮಹಿಳಾ ಟೈಲರ್‌ಗಳು ಮತ್ತು ಸಣ್ಣ ವ್ಯಾಪಾರಿಗಳಿಗೆ ಸುಲಭ ಸಾಲ.',
      hi: 'बिना ITR वाले पहली बार के ग्रामीण उद्यमियों, महिला दर्जियों, डेयरी विक्रेताओं और छोटी कार्यशालाओं के लिए।',
    },
    portalUrl: 'https://www.ujjivansfb.in/business-loans',
  },
  {
    code: 'BAJAJ_MSME_TERM',
    lenderName: 'Bajaj Finserv',
    badge: 'NBFC · Fast Turnaround',
    lenderType: 'NBFC / Microfinance',
    productName: {
      en: 'Bajaj Finserv Flexi MSME Working Capital & Machinery Loan',
      kn: 'ಬಜಾಜ್ ಫಿನ್‌ಸರ್ವ್ ಫ್ಲೆಕ್ಸಿ ಎಂಎಸ್‌ಎಂಇ ದುಡಿಯುವ ಬಂಡವಾಳ ಮತ್ತು ಯಂತ್ರೋಪಕರಣ ಸಾಲ',
      hi: 'बजाज फिनसर्व फ्लेक्सी MSME कार्यशील पूंजी और मशीनरी ऋण',
    },
    interestRate: '14.00% – 22.00% p.a.',
    loanAmountRange: '₹1,00,000 – ₹35,00,000',
    tenureRange: '12 – 60 Months',
    collateralPolicy: {
      en: '100% collateral-free Flexi Term Loan; pay interest only on utilized working capital with online approval.',
      kn: '100% ಗ್ಯಾರಂಟಿ ರಹಿತ ಫ್ಲೆಕ್ಸಿ ಟರ್ಮ್ ಲೋನ್; ಬಳಸಿದ ಮೊತ್ತಕ್ಕೆ ಮಾತ್ರ ಬಡ್ಡಿ ಪಾವತಿಸುವ ಸೌಲಭ್ಯ.',
      hi: '100% बिना गारंटी फ्लेक्सी टर्म लोन; केवल उपयोग की गई कार्यशील पूंजी पर ब्याज देने की सुविधा।',
    },
    bestFor: {
      en: 'Existing micro-enterprises needing rapid seasonal stock purchase or urgent machinery replacement.',
      kn: 'ಹಬ್ಬದ ಸೀಸನ್ ಸ್ಟಾಕ್ ಖರೀದಿ ಅಥವಾ ತುರ್ತು ಯಂತ್ರೋಪಕರಣ ಬದಲಾವಣೆಗೆ ವೇಗದ ಸಾಲ ಬಯಸುವ ಉದ್ಯಮಿಗಳಿಗೆ.',
      hi: 'त्योहारी स्टॉक खरीद या तत्काल मशीनरी बदलने के लिए त्वरित कार्यशील पूंजी चाहने वाले मौजूदा उद्यमों के लिए।',
    },
    portalUrl: 'https://www.bajajfinserv.in/business-loan',
  },
];

export interface YojanaMatchParams {
  query: string;
  state: string;
  areaType: AreaType;
  category: CategoryOption;
  businessStage: BusinessStage;
  totalBudget: number;
}

export function getMatchingGovtYojanas(params: YojanaMatchParams): GovtYojanaInfo[] {
  const q = params.query.toLowerCase();
  const isFoodOrAgro =
    ['oil', 'groundnut', 'millet', 'flour', 'dairy', 'milk', 'food', 'pickle', 'papad', 'ಶೇಂಗಾ', 'ಎಣ್ಣೆ', 'ರಾಗಿ', 'ಹಾಲು', 'तेल', 'आटा', 'डेयरी'].some(
      (kw) => q.includes(kw),
    );
  const isArtisanOrTailor =
    ['tailor', 'stitch', 'sewing', 'blouse', 'carpenter', 'potter', 'craft', 'ಹೊಲಿಗೆ', 'ಟೈಲರ್', 'सिलाई', 'टेलर'].some(
      (kw) => q.includes(kw),
    );

  const scored = RECENT_GOVT_YOJANAS.filter((yojana) => {
    if (yojana.stateFocus && yojana.stateFocus.toLowerCase() !== params.state.toLowerCase()) {
      return false;
    }
    if (yojana.code === 'UDYOGINI' && params.category !== 'Women') {
      return false;
    }
    if (yojana.code === 'LAKHPATI_DIDI' && params.category !== 'Women') {
      return false;
    }
    return true;
  }).map((yojana) => {
    let score = 0;

    if (yojana.code === 'PMFME') {
      score += isFoodOrAgro ? 40 : 8;
    }
    if (yojana.code === 'PM_VISHWAKARMA') {
      score += isArtisanOrTailor ? 42 : 10;
    }
    if (yojana.code === 'PMEGP') {
      score += params.businessStage === 'new' ? 32 : 10;
      if (params.areaType === 'rural') score += 8;
    }
    if (yojana.code === 'UDYOGINI') {
      score +=
        params.state === 'Karnataka' &&
        params.category === 'Women' &&
        params.totalBudget <= 300000
          ? 36
          : 12;
    }
    if (yojana.code === 'LAKHPATI_DIDI') {
      score += params.category === 'Women' && params.areaType === 'rural' ? 28 : 10;
    }
    if (yojana.code === 'PM_MUDRA') {
      score += params.businessStage === 'existing' ? 38 : 22;
    }

    return { yojana, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.yojana).slice(0, 4);
}
