import React from 'react';
import { useNavigate } from 'react-router-dom';
import { SqueezeCarousel, type SqueezeSlide } from '@/src/components/ui/carousel-squeeze';
import { useLanguage } from '@/src/context/LanguageContext';
import { LanguageCode } from '@/src/types/dpr';

export const settings = {
  height: 320,
  gap: 16,
  slatGap: 8,
  slatWidth: 8,
  radius: 14,
  duration: 950,
  hoverGrow: true,
  autoplay: false,
  interval: 6000,
  controls: true,
};

type DemoProps = Partial<typeof settings>;

const mark = (text: string) => (
  <span className="inline-flex items-center rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold tracking-tight text-[#141414] shadow-xs">
    {text}
  </span>
);

const GALLERY_HEADING: Record<LanguageCode, { eyebrow: string; title: string; subtitle: string }> = {
  en: {
    eyebrow: 'Rural Micro-Enterprise Photo Library',
    title: 'Real Village Businesses Powered by Local Loan Plans',
    subtitle: 'Browse thriving rural trades—from tailoring and dairy farming to cold-pressed oil mills—matched to Mudra, PMEGP, PM Vishwakarma, and PMFME subsidies.',
  },
  kn: {
    eyebrow: 'ಗ್ರಾಮೀಣ ಸಣ್ಣ ಉದ್ಯಮಗಳ ಫೋಟೋ ಗ್ಯಾಲರಿ',
    title: 'ಸ್ಥಳೀಯ ಸಾಲ ಯೋಜನೆಗಳಿಂದ ಬೆಳೆಯುತ್ತಿರುವ ಗ್ರಾಮೀಣ ಉದ್ಯಮಗಳು',
    subtitle: 'ಟೈಲರಿಂಗ್, ಹೈನುಗಾರಿಕೆ, ಶೇಂಗಾ ಎಣ್ಣೆ ಗಾಣ ಮತ್ತು ಸಿರಿಧಾನ್ಯ ಘಟಕಗಳಂತಹ ಗ್ರಾಮೀಣ ವ್ಯಾಪಾರ ಮಾದರಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ.',
  },
  hi: {
    eyebrow: 'ग्रामीण सूक्ष्म उद्यम फोटो लाइब्रेरी',
    title: 'स्थानीय ऋण योजनाओं से सशक्त होते ग्रामीण व्यवसाय',
    subtitle: 'टेलरिंग, डेयरी फार्मिंग, कोल्ड-प्रेस्ड तेल मिल और मिलेट आटा चक्की जैसे वास्तविक ग्रामीण उद्यमों की झलक देखें।',
  },
};

export default function SqueezeCarouselDemo(props: DemoProps) {
  const options = { ...settings, ...props };
  const navigate = useNavigate();
  const { language } = useLanguage();
  const heading = GALLERY_HEADING[language];

  const slides: SqueezeSlide[] = [
    {
      id: 'tailoring',
      title: 'Tailoring & Women Garment Stitching Units.',
      description:
        'Start with 2 electric sewing machines under Karnataka Udyogini or PM Vishwakarma with up to 30% subsidy and 5% artisan loan interest.',
      action: 'Plan This Business',
      overlay: mark('Tailoring · ₹80,000'),
      image: '/src/assets/images/hero_rural_entrepreneur_1796121847664.jpg',
      imageAlt: 'Rural woman entrepreneur working at her tailoring and sewing workshop',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'csc-advisory',
      title: 'Gram One & CSC Assisted Loan Readiness.',
      description:
        'Village Level Entrepreneurs help local applicants prepare complete Detailed Project Reports in Kannada, Hindi, and English in minutes.',
      action: 'Start Free Plan',
      overlay: mark('Gram One · CSC Desk'),
      image: '/src/assets/images/csc_loan_consultation_1796121847591.jpg',
      imageAlt: 'Rural citizen reviewing a bankable project report with a village CSC operator',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'groundnut-oil',
      title: 'Cold-Pressed Groundnut & Edible Oil Mills.',
      description:
        'Davangere agro-processors qualify for 35% credit-linked capital subsidy under PMFME plus steady cattle-cake revenue from local dairies.',
      action: 'View Sample DPR',
      overlay: mark('Cold-Pressed Oil · PMFME'),
      image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Fresh golden cold-pressed edible cooking oil and seeds in glass jars',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'dairy',
      title: 'Rural Dairy Farming & Chilling Cooperatives.',
      description:
        'Finance 2 high-yield milch animals with predictable weekly milk cooperative payouts and comfortable 36-month Mudra repayment.',
      action: 'Estimate Dairy Loan',
      overlay: mark('Dairy Unit · ₹1,50,000'),
      image: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Healthy dairy cattle grazing on lush green rural meadow pastures',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'millet',
      title: 'Millet Flour Milling & Value-Added Snacks.',
      description:
        'Turn locally harvested ragi and jowar into packaged flours for district schools, Anganwadis, and nearby urban grocers.',
      action: 'Explore Food Subsidies',
      overlay: mark('Millet Processing · 35% Grant'),
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Freshly harvested grains and milled flour in traditional sacks',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'kirana',
      title: 'Village Kirana & Digital UPI Provision Stores.',
      description:
        'Fast working-capital turnover across daily staples with collateral-free PM Mudra Shishu and Kishor credit lines.',
      action: 'Check Loan Limit',
      overlay: mark('Kirana Retail · Mudra'),
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Well-stocked local grocery shelves with fresh produce and staples',
      onAction: () => navigate('/advisor'),
    },
    {
      id: 'artisan',
      title: 'Traditional Rural Pottery & Craft Workshops.',
      description:
        'Artisans under PM Vishwakarma receive ₹15,000 toolkit grants and ₹500 daily training stipends alongside 5% interest loans.',
      action: 'Check Vishwakarma Plan',
      overlay: mark('Artisan Craft · 5% Loan'),
      image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Artisan hands shaping clay pottery inside a sunlit rural workshop',
      onAction: () => navigate('/advisor'),
    },
  ];

  return (
    <div className="w-full">
      <div className="mb-4 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#627e4a]">
          {heading.eyebrow}
        </p>
        <h2 className="font-editorial mt-1.5 text-2xl font-normal tracking-tight text-[#141414] sm:text-4xl text-balance">
          {heading.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{heading.subtitle}</p>
      </div>

      <SqueezeCarousel
        slides={slides}
        label="Rural micro-enterprise photo library"
        accent="#627e4a"
        accentForeground="#ffffff"
        {...options}
      />
    </div>
  );
}
