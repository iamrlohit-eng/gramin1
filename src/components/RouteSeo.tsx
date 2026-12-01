import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SeoMetaEntry {
  title: string;
  description: string;
  robots?: string;
}

const ROUTE_SEO: Array<{ match: (pathname: string) => boolean; meta: SeoMetaEntry }> = [
  {
    match: (p) => p === '/' || p === '/intro',
    meta: {
      title: 'GraminArtha AI – Interactive 3D Showcase & Loan Studio',
      description:
        'Explore GraminArtha AI in English, Kannada, and Hindi. Turn rural micro-enterprise ideas into bank-ready loan reports and subsidy matches in 2 minutes.',
    },
  },
  {
    match: (p) => p === '/overview',
    meta: {
      title: 'GraminArtha AI – Bank-Ready Rural Business Loan Reports',
      description:
        'Turn your rural business skill into a bank-ready loan report in 2 minutes. Get Mudra & PMEGP subsidy matching and PDF plans in English, Kannada, and Hindi.',
    },
  },
  {
    match: (p) => p.startsWith('/yojanas'),
    meta: {
      title: 'Govt Yojanas & MSME Business Loans | GraminArtha AI',
      description:
        'Compare live PM Mudra, PMEGP, PM Vishwakarma, PMFME, Karnataka Udyogini, and private MSME bank loan options updated continuously across India.',
    },
  },
  {
    match: (p) => p.startsWith('/advisor'),
    meta: {
      title: 'Loan Advisor & Voice DPR Builder | GraminArtha AI',
      description:
        'Speak or enter your rural business idea in Kannada, Hindi, or English to compute project cost, eligible subsidy, DSCR, EMI, and a downloadable bank DPR PDF.',
    },
  },
  {
    match: (p) => p === '/report/sample',
    meta: {
      title: 'Sample Bankable Project Report (DPR) | GraminArtha AI',
      description:
        'Preview a complete bank-ready Detailed Project Report with 12-month cash flow, break-even analysis, Udyogini subsidy breakdown, and SHA-256 QR verification.',
    },
  },
  {
    match: (p) => p.startsWith('/report/'),
    meta: {
      title: 'Generated Bankable DPR Report | GraminArtha AI',
      description:
        'Private session Detailed Project Report generated on GraminArtha AI with financial projections and printable A4 bank format.',
      robots: 'noindex, nofollow',
    },
  },
  {
    match: (p) => p.startsWith('/verify'),
    meta: {
      title: 'Verify DPR SHA-256 Bank Audit Seal | GraminArtha AI',
      description:
        'Verify the authenticity and rupee-level integrity of a GraminArtha AI Detailed Project Report using its Audit ID or QR seal.',
    },
  },
  {
    match: (p) => p === '/about',
    meta: {
      title: 'About GraminArtha AI – Financial Methodology & Mission',
      description:
        'Learn how GraminArtha AI computes bankable DSCR, cash flows, and subsidy eligibility for rural entrepreneurs and CSC / Gram One centres.',
    },
  },
  {
    match: (p) => p === '/privacy',
    meta: {
      title: 'Privacy Policy & Device-Only Data Safety | GraminArtha AI',
      description:
        'Read how GraminArtha AI keeps applicant names and phone numbers in browser sessionStorage, handles voice input, and protects user privacy.',
    },
  },
  {
    match: (p) => p === '/terms',
    meta: {
      title: 'Terms of Use & Financial Disclaimers | GraminArtha AI',
      description:
        'Review terms of service, bank sanction disclaimers, acceptable usage guidelines, and open-source licensing for GraminArtha AI.',
    },
  },
  {
    match: (p) => p === '/contact',
    meta: {
      title: 'Contact & CSC Support Desk | GraminArtha AI',
      description:
        'Reach the GraminArtha AI team for technical help, scheme feedback, CSC / Gram One operator support, or privacy inquiries.',
    },
  },
  {
    match: (p) => p === '/login',
    meta: {
      title: 'Sign In or Instant Guest Access | GraminArtha AI',
      description:
        'Access GraminArtha AI as a rural entrepreneur without registration, or sign in as a CSC / Gram One operator.',
      robots: 'noindex, nofollow',
    },
  },
];

function upsertMeta(selector: string, attrs: Record<string, string>, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export const RouteSeo: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const matched = ROUTE_SEO.find((entry) => entry.match(pathname))?.meta ?? {
      title: 'GraminArtha AI – Bank-Ready Rural Business Loan Reports',
      description:
        'Turn your rural business skill into a bank-ready loan report in 2 minutes with Mudra, PMEGP, and state subsidy matching.',
    };

    const canonicalUrl = `${window.location.origin}${pathname === '/' ? '/overview' : pathname}`;

    document.title = matched.title;
    upsertMeta('meta[name="description"]', { name: 'description' }, matched.description);
    upsertMeta('meta[name="robots"]', { name: 'robots' }, matched.robots || 'index, follow');
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, matched.title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, matched.description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, matched.title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, matched.description);
    upsertCanonical(canonicalUrl);
  }, [pathname]);

  return null;
};
