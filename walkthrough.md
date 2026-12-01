# Security Summary

**Reviewed Files**: 16
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Missing Rate Limiting & Security Headers | `server.ts` | 700–762 | API routes lacked burst rate limiting and baseline HTTP response hardening headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). | Medium | Fixed | Added sliding-window per-IP rate limiters across `/api/v1/generate-dpr`, `/api/v1/tts`, `/api/v1/contact`, `/api/v1/audit-seal`, `/api/v1/verify/check`, and `/api/auth/*`, plus baseline response headers and `app.disable('x-powered-by')`. |
| Unbounded Input Lengths on DPR Payload | `server/dprPipeline.ts` | 123–172 | `user_query`, `district`, and `total_budget` lacked explicit maximum length and range caps during request validation. | Medium | Fixed | Enforced upper bounds (`user_query <= 2000` chars, `district <= 100` chars, `total_budget` between `1,000` and `100,000,000`) returning HTTP `422`. |
| Permissive OAuth Popup Origin Check | `src/context/AuthContext.tsx` | 39–52 | `.run.app` origins were accepted without explicitly checking the HTTPS scheme. | Low | Fixed | Restricted `.run.app` origin verification to `https:` while keeping `localhost` / `127.0.0.1` for local development. |
| Misleading JSON-LD Provider Type | `index.html` | 50–64 | Structured data listed `GovernmentService` as the provider rather than the independent application organization. | Low | Fixed | Updated Schema.org metadata to `WebApplication` with `Organization` provider (`GraminArtha AI`) and added per-route canonical/meta management in `src/components/RouteSeo.tsx`. |
| Unused Legacy Script | `dpr_pdf_generator.py` | 1–889 | Root-level prototype duplicate of `backend/pdf_generator.py` remained unreferenced in the workspace. | Low | Fixed | Removed the unused duplicate file cleanly. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts`, `.env.example` | OAuth client secrets and Supabase service keys stay strictly in server `process.env`; never sent to the browser. |
| Applicant PII Privacy | `src/pages/AdvisorPage.tsx`, `src/pages/ReportPage.tsx`, `server/dprPipeline.ts` | Applicant names and phone numbers stay strictly in browser `sessionStorage` and extra fields are rejected (`422`) by the DPR endpoint. |
| Static PDF Path Confinement | `server.ts` | `/static/:filename` validates safe filenames and enforces `path.resolve` stays inside `backend/generated_pdfs/`. |
| Authentication & CORS | `server.ts`, `src/context/AuthContext.tsx` | Protected endpoints verify signed session tokens/cookies and mutation routes check `Origin` or custom `X-Requested-With` header; no wildcard `*` CORS. |
| Dependency Audit | `package.json`, `bun.lock` | `bun audit` completed with 0 vulnerabilities across 380 checked packages. |

---

## PoC Verification

### Unbounded DPR Input & Disallowed PII Rejection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Oversized / Disallowed Extra Field Input |
| Impact | Medium |
| Affected File | `server/dprPipeline.ts:117-172` |
| Test Scenario | `POST /api/v1/generate-dpr` with `user_query` of `2005` characters or extra field `applicantPhone` |

#### How It Was Fixed
Added strict allowlist rejection (`ALLOWED_KEYS`) and explicit string length / numeric range bounds in `validateAdvisorRequest`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `POST /api/v1/generate-dpr` in `server.ts:806` | Rate limiter checks IP window (`25/min`), forwards body to `validateAdvisorRequest`. |
| 2 | `validateAdvisorRequest` checks `ALLOWED_KEYS` and `userQuery.length > 2000` | Rejects extra keys or oversized text into `errors[]`. |
| 3 | Handler sees `!validation.ok` | **Handled Safely** — Returns HTTP `422` without invoking PDF/LLM pipeline. |

#### Conclusion
**Fix Verified** - Oversized payloads and extra PII fields are blocked cleanly at the validation boundary.

### Static PDF Path Traversal Attempt
#### Summary
| Field | Value |
|---|---|
| Issue Type | Path Traversal |
| Impact | High |
| Affected File | `server.ts:764-775` |
| Test Scenario | `GET /static/..%2fserver.ts` |

#### How It Was Fixed
Validated the filename parameter against `/^[A-Za-z0-9._-]+\.pdf$/i` and verified `path.resolve` stays inside `GENERATED_PDFS_DIR + path.sep`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /static/:filename` | Parameter `../server.ts` extracted. |
| 2 | Filename regex `/^[A-Za-z0-9._-]+\.pdf$/i` checked | Fails validation immediately. |
| 3 | Response returned | **Handled Safely** — Returns HTTP `400` (`Invalid PDF filename.`). |

#### Conclusion
**Fix Verified** - Directory traversal outside `backend/generated_pdfs/` cannot read server source or system files.
