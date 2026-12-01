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

  // 8. Terms & Privacy Consent Gate + Before/After PDF History Tracking
  const guestUnconsentedRes = await fetch(`${BASE_URL}/api/auth/guest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ termsAccepted: false }),
  });
  assert.equal(guestUnconsentedRes.status, 200);
  const guestData = await guestUnconsentedRes.json();
  assert.ok(guestData.token);
  assert.equal(guestData.session?.termsAccepted, false);

  const blockedDprRes = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'GraminArthaApp',
      Authorization: `Bearer ${guestData.token}`,
    },
    body: JSON.stringify({
      user_query: 'Dairy farming unit with 2 cows',
      language: 'en',
      business_stage: 'new',
      district: 'Davangere',
      area_type: 'rural',
      total_budget: 150000,
      own_contribution: 15000,
      category: 'Women',
    }),
  });
  assert.equal(blockedDprRes.status, 403, 'DPR generation must block unconsented user');

  const blockedPdfRes = await fetch(`${BASE_URL}${dpr.pdf_url}`, {
    headers: { Authorization: `Bearer ${guestData.token}` },
  });
  assert.equal(blockedPdfRes.status, 403, 'PDF download must block unconsented user');

  const acceptTermsRes = await fetch(`${BASE_URL}/api/auth/accept-terms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'GraminArthaApp',
      Authorization: `Bearer ${guestData.token}`,
    },
    body: JSON.stringify({ accepted: true }),
  });
  assert.equal(acceptTermsRes.status, 200);
  const acceptedData = await acceptTermsRes.json();
  assert.equal(acceptedData.ok, true);
  assert.equal(acceptedData.session?.termsAccepted, true);
  const consentedToken = acceptedData.token;

  // Report #1 ("Before")
  const gen1Res = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'GraminArthaApp',
      Authorization: `Bearer ${consentedToken}`,
    },
    body: JSON.stringify({
      user_query: 'Tailoring unit with 2 sewing machines',
      language: 'en',
      business_stage: 'new',
      district: 'Davangere',
      area_type: 'rural',
      total_budget: 80000,
      own_contribution: 4000,
      category: 'Women',
    }),
  });
  assert.equal(gen1Res.status, 200);
  const gen1 = await gen1Res.json();
  assert.equal(gen1.history_meta?.sequence_number, 1);

  // Report #2 ("After")
  const gen2Res = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'GraminArthaApp',
      Authorization: `Bearer ${consentedToken}`,
    },
    body: JSON.stringify({
      user_query: 'Dairy farming unit with 2 high-yield cows',
      language: 'en',
      business_stage: 'new',
      district: 'Harihar',
      area_type: 'rural',
      total_budget: 150000,
      own_contribution: 7500,
      category: 'Women',
    }),
  });
  assert.equal(gen2Res.status, 200);
  const gen2 = await gen2Res.json();
  assert.equal(gen2.history_meta?.sequence_number, 2);
  assert.equal(gen2.history_meta?.previous_audit_id, gen1.audit_seal.audit_id);

  // Download Report #1 PDF cleanly with consented token and confirm download counter increments
  const dl1Res = await fetch(`${BASE_URL}${gen1.pdf_url}`, {
    headers: { Authorization: `Bearer ${consentedToken}` },
  });
  assert.equal(dl1Res.status, 200);
  assert.equal(dl1Res.headers.get('content-type'), 'application/pdf');

  // Verify Before/After Single-User History endpoint (no cross-user tracker)
  const histRes = await fetch(`${BASE_URL}/api/v1/reports/history`, {
    headers: { Authorization: `Bearer ${consentedToken}` },
  });
  assert.equal(histRes.status, 200);
  const hist = await histRes.json();
  assert.equal(hist.myTotalGenerated, 2);
  assert.equal(hist.myTotalDownloads, 1);
  assert.equal(hist.previousReport?.audit_id, gen1.audit_seal.audit_id);
  assert.equal(hist.latestReport?.audit_id, gen2.audit_seal.audit_id);
  assert.equal(hist.allUsersTracker, undefined, 'Cross-user tracker must be removed');
  assert.equal(hist.totalPlatformReports, undefined);
  assert.equal(hist.totalTrackedUsers, undefined);

  // Verify single-user login logs belong solely to the signed-in user
  const userALogsRes = await fetch(`${BASE_URL}/api/auth/login-history`, {
    headers: { Authorization: `Bearer ${consentedToken}` },
  });
  assert.equal(userALogsRes.status, 200);
  const userALogs = await userALogsRes.json();
  assert.ok(Array.isArray(userALogs.records) && userALogs.records.length >= 1);
  assert.ok(
    userALogs.records.every((rec) => rec.user_id === acceptedData.session?.userId),
    'Login logs must belong strictly to the signed-in user'
  );

  // Verify strict single-user isolation with a second independent guest user
  const userBRes = await fetch(`${BASE_URL}/api/auth/guest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ termsAccepted: true }),
  });
  assert.equal(userBRes.status, 200);
  const userBData = await userBRes.json();
  const userBHistRes = await fetch(`${BASE_URL}/api/v1/reports/history`, {
    headers: { Authorization: `Bearer ${userBData.token}` },
  });
  assert.equal(userBHistRes.status, 200);
  const userBHist = await userBHistRes.json();
  assert.equal(userBHist.myTotalGenerated, 0, 'User B must not see User A reports');
  assert.equal(userBHist.myHistory.length, 0);

  const userBCrossOpen = await fetch(
    `${BASE_URL}/api/v1/reports/${encodeURIComponent(gen1.audit_seal.audit_id)}`,
    { headers: { Authorization: `Bearer ${userBData.token}` } }
  );
  assert.equal(userBCrossOpen.status, 404, 'User B must not open User A historical report');

  const userBLogsRes = await fetch(`${BASE_URL}/api/auth/login-history`, {
    headers: { Authorization: `Bearer ${userBData.token}` },
  });
  assert.equal(userBLogsRes.status, 200);
  const userBLogs = await userBLogsRes.json();
  assert.ok(
    Array.isArray(userBLogs.records) &&
      userBLogs.records.every((rec) => rec.user_id === userBData.session?.userId),
    'User B login logs must not contain User A records'
  );

  // Verify older ("Before") report can be reopened directly via GET /api/v1/reports/:auditId
  const reopenRes = await fetch(
    `${BASE_URL}/api/v1/reports/${encodeURIComponent(gen1.audit_seal.audit_id)}`,
    { headers: { Authorization: `Bearer ${consentedToken}` } }
  );
  assert.equal(reopenRes.status, 200);
  const reopenData = await reopenRes.json();
  assert.equal(reopenData.report?.audit_seal?.audit_id, gen1.audit_seal.audit_id);
  console.log('✓ Terms/Privacy consent gate, single-user isolation & Before/After PDF history tracking passed');

  // 9. Gramin AI Chat Validation & Contact Support Email Check
  assert.equal(contactJson.supportEmail, 'aparajithag123@gmail.com');

  const emptyChatRes = await fetch(`${BASE_URL}/api/v1/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ message: '   ', language: 'en' }),
  });
  assert.equal(emptyChatRes.status, 400, 'Empty chat message must return 400');

  const longChatRes = await fetch(`${BASE_URL}/api/v1/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ message: 'a'.repeat(1600), language: 'en' }),
  });
  assert.equal(longChatRes.status, 400, 'Oversized chat message must return 400');
  console.log('✓ Gramin AI chat validation & Gmail inquiry support destination passed');

  // 10. Firebase Google Auth Config & Token Verification Guard
  const authCfgRes = await fetch(`${BASE_URL}/api/auth/config`);
  assert.equal(authCfgRes.status, 200);
  const authCfg = await authCfgRes.json();
  assert.equal(authCfg.googleMode, 'firebase');
  assert.equal(authCfg.googleEnabled, true);

  const badFirebaseRes = await fetch(`${BASE_URL}/api/auth/firebase-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'GraminArthaApp' },
    body: JSON.stringify({ idToken: 'not-a-valid-jwt', termsAccepted: true }),
  });
  assert.equal(badFirebaseRes.status, 401);
  console.log('✓ Firebase Google Sign-In config & token rejection passed');

  // 11. Multilingual & Budget Tier DPR Generation Resilience
  const edgeCases = [
    {
      label: 'Kannada Minimum Budget Rural Women',
      body: {
        user_query: 'ದಾವಣಗೆರೆ ಶೇಂಗಾ ಎಣ್ಣೆ ಘಟಕ',
        language: 'kn',
        business_stage: 'new',
        district: 'Davangere',
        area_type: 'rural',
        total_budget: 10000,
        own_contribution: 500,
        category: 'Women',
      },
    },
    {
      label: 'Hindi High Budget Urban General Existing',
      body: {
        user_query: '2 दुधारू गायों के साथ ग्रामीण डेयरी और दूध आपूर्ति इकाई',
        language: 'hi',
        business_stage: 'existing',
        district: 'Mandya',
        area_type: 'urban',
        total_budget: 2500000,
        own_contribution: 250000,
        category: 'General',
      },
    },
  ];
  for (const ec of edgeCases) {
    const res = await fetch(`${BASE_URL}/api/v1/generate-dpr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GraminArthaApp',
        Authorization: `Bearer ${consentedToken}`,
      },
      body: JSON.stringify(ec.body),
    });
    assert.equal(res.status, 200, `${ec.label} must return 200`);
    const body = await res.json();
    assert.ok(body.audit_seal?.audit_id?.startsWith('GA-26091-'), `${ec.label} must include audit seal`);
    assert.ok(body.financial_analysis?.emi, `${ec.label} must include EMI`);
  }
  console.log('✓ Multilingual & budget tier DPR generation edge cases passed');

  console.log('\nALL AUDIT & REGRESSION TESTS PASSED.');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
