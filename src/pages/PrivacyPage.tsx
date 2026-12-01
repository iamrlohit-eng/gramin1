import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
        <section className="rounded-[24px] border border-slate-200/80 bg-gradient-to-b from-[#dcecf5]/70 to-white p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Last Updated: December 2026</span>
          </div>
          <h1 className="font-editorial mt-3 text-3xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl">
            Privacy Policy &amp; Data Safety
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            GraminArtha AI is built on a privacy-first architecture so rural entrepreneurs and Gram
            One / CSC operators can prepare Detailed Project Reports without exposing personal names
            or phone numbers to external financial calculation APIs.
          </p>
        </section>

        <article className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-display text-base font-bold text-[#141414]">
              1. Applicant Details Stay Strictly on Your Device
            </h2>
            <p className="mt-1.5">
              When you enter an applicant&apos;s full name or mobile number in the Loan Advisor,
              that information is stored strictly inside your browser&apos;s local{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">sessionStorage</code>{' '}
              (<code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">graminartha_local_pii</code>)
              so it can be merged locally into your printed or exported PDF. Those personal fields
              are never transmitted in the <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">POST /api/v1/generate-dpr</code>{' '}
              payload and are automatically cleared when you click Reset Form or close your browser
              session.
            </p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-[#141414]">
              2. Project Inputs &amp; Cryptographic Verification Registry
            </h2>
            <p className="mt-1.5">
              Non-personal business parameters (business idea summary, district, rural/urban area
              type, total budget, own contribution, and subsidy category) are processed on our server
              to calculate project financials, scheme matches, and compiled A4 PDFs. Aggregate
              financial seal metadata (Audit ID, district, business type, budget, subsidy, DSCR,
              and SHA-256 fingerprint) is retained in the verification registry so banks can verify
              document authenticity at <Link to="/verify" className="font-semibold text-[#4d6839] underline">/verify</Link>.
            </p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-[#141414]">
              3. Microphone &amp; Voice Accessibility
            </h2>
            <p className="mt-1.5">
              Voice dictation on the Loan Advisor uses your browser&apos;s Web Speech API only when
              you explicitly click &ldquo;Speak Your Idea&rdquo;. We never record audio in the
              background or store raw microphone recordings on our servers. Audio guides use your
              device&apos;s speech synthesis or our text-to-speech endpoint (<code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/api/v1/tts</code>)
              solely for the static guide script.
            </p>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-[#141414]">
              4. Cookies, Local Storage &amp; Authentication
            </h2>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Essential Session Cookie:</strong> Signed <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">HttpOnly; Secure; SameSite=None</code>{' '}
                session cookie (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">graminartha_sid</code>) used to authenticate guest and CSC operator sessions.
              </li>
              <li>
                <strong>Preferences Storage:</strong> <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">localStorage</code>{' '}
                stores your selected language (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">en</code>, <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">kn</code>, <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">hi</code>), seen scheme alert IDs, and privacy notice acknowledgement.
              </li>
              <li>
                <strong>Operator Sign-In:</strong> If you sign in with Google or email as a Gram One / CSC operator, only your email identifier and sign-in timestamp are logged for session security.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-base font-bold text-[#141414]">
              5. Your Rights &amp; Contact
            </h2>
            <p className="mt-1.5">
              You may clear your device-stored applicant data at any time via browser storage
              controls or the Reset Form button. For data removal or privacy questions, reach us at{' '}
              <a href="mailto:aparajithag123@gmail.com" className="font-semibold text-[#4d6839] underline">
                aparajithag123@gmail.com
              </a>{' '}
              or through our <Link to="/contact" className="font-semibold text-[#4d6839] underline">Contact page</Link>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
};
