import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

async function runTests() {
  console.log(`Running GraminArtha AI audit & regression checks against ${BASE_URL}...`);

  // 1. Health & Security Headers
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200, 'Health endpoint should return 200');
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.ok(
    (healthRes.headers.get('permissions-policy') || '').includes('microphone=(self)'),
    'Permissions-Policy must allow microphone=(self)'
  );
  assert.equal(healthRes.headers.get('x-powered-by'), null, 'X-Powered-By should be disabled');
  console.log('✓ Health & HTTP security headers passed');

  // 2. Technical SEO endpoints (robots.txt + sitemap.xml)
  const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const robotsTxt = await robotsRes.text();
  assert.ok(robotsTxt.includes('Disallow: /api/'));
  assert.ok(robotsTxt.includes('Sitemap: '));

  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  const sitemapXml = await sitemapRes.text();
  assert.ok(sitemapXml.includes('<urlset'));
  for (const route of ['/overview', '/yojanas', '/advisor', '/about', '/privacy', '/terms', '/contact']) {
    assert.ok(sitemapXml.includes(`${route}</loc>`), `Sitemap must include ${route}`);
  }
  console.log('✓ robots.txt & sitemap.xml checks passed');

  // 3. Input Validation & Edge Cases on /api/v1/generate-dpr
  const invalidPayloads = [
    { name: 'empty object', body: {} },
    {
      name: 'oversized query >2000 chars',
      body: {
        user_query: 'x'.repeat(2005),
        language: 'en',
        business_stage: 'new',
        district: 'Davangere',
        area_type: 'rural',
        total_budget: 80000,
        own_contribution: 8000,
        category: 'Women',
      },
    },
    {
      name: 'extra disallowed PII field',
      body: {
        user_query: 'Tailoring unit',
        language: 'en',
        business_stage: 'new',
        district: 'Davangere',
        area_type: 'rural',
        total_budget: 80000,
        own_contribution: 8000,
        category: 'Women',
        applicantPhone: '9845012345',
      },
    },
    {
      name: 'own_contribution exceeds budget',
      body: {
        user_query: 'Tailoring unit',
        language: 'en',
        business_stage: 'new',
        district: 'Davangere',
        area_type: 'rural',
        total_budget: 50000,
        own_contribution: 60000,
        category: 'Women',
      },
    },
  ];

  for (const tc of invalidPayloads) {
    const res = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tc.body),
    });
    assert.equal(res.status, 422, `Expected 422 for ${tc.name}`);
  }
  console.log('✓ Strict 8-field DPR validation & bounds checks passed');

  // 4. End-to-End DPR Generation + SHA-256 Seal + Tamper Rejection
  const validDprRes = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_query: 'Tailoring and blouse stitching unit with 2 electric sewing machines',
      language: 'en',
      business_stage: 'new',
      district: 'Davangere',
      area_type: 'rural',
      total_budget: 80000,
      own_contribution: 8000,
      category: 'Women',
    }),
  });
  assert.equal(validDprRes.status, 200);
  const dpr = await validDprRes.json();
  assert.ok(dpr.audit_seal?.audit_id?.startsWith('GA-26091-'));
  assert.ok(dpr.pdf_url?.startsWith('/static/'));

  const pdfRes = await fetch(`${BASE_URL}${dpr.pdf_url}`);
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');

  // Verify unmodified values pass
  const checkOkRes = await fetch(`${BASE_URL}/api/v1/verify/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audit_id: dpr.audit_seal.audit_id,
      district: dpr.audit_seal.district,
      business_type: dpr.audit_seal.business_type,
      total_budget: Number(dpr.financial_analysis.cashflow.cost.total_cost),
      subsidy_amount: Number(dpr.financial_analysis.cashflow.cost.subsidy_amount),
      net_loan: Number(dpr.financial_analysis.cashflow.cost.bank_loan),
      dscr: Number(dpr.financial_analysis.dscr.dscr),
      scheme_name: dpr.scheme_match.scheme_name,
    }),
  });
  assert.equal(checkOkRes.status, 200);
  const checkOkJson = await checkOkRes.json();
  assert.equal(checkOkJson.authentic, true, 'Original figures must verify as authentic');

  // Verify Rs. 1 tampering fails
  const checkTamperRes = await fetch(`${BASE_URL}/api/v1/verify/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audit_id: dpr.audit_seal.audit_id,
      district: dpr.audit_seal.district,
      business_type: dpr.audit_seal.business_type,
      total_budget: Number(dpr.financial_analysis.cashflow.cost.total_cost) + 1,
      subsidy_amount: Number(dpr.financial_analysis.cashflow.cost.subsidy_amount),
      net_loan: Number(dpr.financial_analysis.cashflow.cost.bank_loan),
      dscr: Number(dpr.financial_analysis.dscr.dscr),
      scheme_name: dpr.scheme_match.scheme_name,
    }),
  });
  const checkTamperJson = await checkTamperRes.json();
  assert.equal(checkTamperJson.authentic, false, 'Modified Rs. 1 budget must fail tamper check');
  console.log('✓ E2E DPR generation, PDF download, and SHA-256 tamper detection passed');

  // 5. Path Traversal Blocking on /static/
  const traversalRes = await fetch(`${BASE_URL}/static/..%2fserver.ts`);
  assert.ok(traversalRes.status === 400 || traversalRes.status === 403 || traversalRes.status === 404);
  console.log('✓ Static path traversal protection passed');

  // 6. Contact Endpoint Validation + XSS-safe Storage
  const badContact = await fetch(`${BASE_URL}/api/v1/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ name: 'A', email: 'not-an-email', message: 'hi' }),
  });
  assert.equal(badContact.status, 400);

  const goodContact = await fetch(`${BASE_URL}/api/v1/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({
      name: 'Ramesh Test',
      email: 'ramesh@example.com',
      topic: 'DPR & Loan Scheme Question',
      message: 'Testing contact form submission validation cleanly.',
    }),
  });
  assert.equal(goodContact.status, 201);
  const contactJson = await goodContact.json();
  assert.equal(contactJson.ok, true);
  assert.ok(contactJson.ticketId?.startsWith('GA-SUP-'));
  console.log('✓ Contact validation & submission passed');

  // 7. Protected Auth Boundary Check
  const unauthHistory = await fetch(`${BASE_URL}/api/auth/login-history`);
  assert.equal(unauthHistory.status, 401);
  console.log('✓ Auth session guard passed');

  console.log('\nALL AUDIT & REGRESSION TESTS PASSED.');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
