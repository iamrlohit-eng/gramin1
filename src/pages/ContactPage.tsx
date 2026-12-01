import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Inbox,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  RefreshCw,
  Send,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  buildGmailWebComposeUrl,
  buildInquiryEmailPreview,
  connectGmailWithGoogle,
  disconnectGmailGoogle,
  getInMemoryGmailToken,
  listRecentGmailInquiries,
  sendInquiryViaGmail,
  subscribeGmailAuthState,
  SUPPORT_INQUIRY_EMAIL,
  type GmailInquirySummary,
} from '../lib/gmailWorkspace';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { GmailConfirmModal } from '../components/GmailConfirmModal';
import { useAuth } from '../context/AuthContext';

export const ContactPage: React.FC = () => {
  const { session } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('DPR & Loan Scheme Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successNote, setSuccessNote] = useState('');
  const [ticketId, setTicketId] = useState('');

  // Gmail Workspace OAuth state (access token held strictly in memory)
  const [gmailUser, setGmailUser] = useState<FirebaseUser | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState(Boolean(getInMemoryGmailToken()));
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [gmailError, setGmailError] = useState('');

  // Mandatory Gmail Send confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sendingGmail, setSendingGmail] = useState(false);

  // Recent Gmail Inquiries (via gmail.readonly when authorized)
  const [recentMails, setRecentMails] = useState<GmailInquirySummary[]>([]);
  const [loadingMails, setLoadingMails] = useState(false);
  const [mailFeedError, setMailFeedError] = useState('');

  const refreshGmailInquiries = async () => {
    if (!getInMemoryGmailToken()) return;
    setLoadingMails(true);
    setMailFeedError('');
    try {
      const items = await listRecentGmailInquiries(5);
      setRecentMails(items);
    } catch (err) {
      if (err instanceof Error && err.message === 'GMAIL_REAUTH_REQUIRED') {
        setHasGmailToken(false);
        setMailFeedError('Session expired. Please reconnect Google to view Gmail inquiry threads.');
      } else {
        setMailFeedError(
          err instanceof Error ? err.message : 'Unable to fetch recent Gmail inquiry threads.'
        );
      }
    } finally {
      setLoadingMails(false);
    }
  };

  useEffect(() => {
    const unsub = subscribeGmailAuthState((user) => {
      setGmailUser(user);
      const tokenPresent = Boolean(getInMemoryGmailToken());
      setHasGmailToken(tokenPresent);
      if (user?.email && !email) setEmail(user.email);
      if (user?.displayName && !name) setName(user.displayName);
      if (tokenPresent) {
        void refreshGmailInquiries();
      } else {
        setRecentMails([]);
      }
    });
    return () => unsub();
  }, [email, name]);

  useEffect(() => {
    if (session?.operatorEmail && !email) setEmail(session.operatorEmail);
    if (session?.operatorName && !name) setName(session.operatorName);
  }, [session, email, name]);

  const handleConnectGmail = async () => {
    setGmailError('');
    setConnectingGmail(true);
    try {
      const { user, accessToken } = await connectGmailWithGoogle();
      setGmailUser(user);
      setHasGmailToken(Boolean(accessToken));
      if (user.email && !email) setEmail(user.email);
      if (user.displayName && !name) setName(user.displayName);
      if (accessToken) {
        void refreshGmailInquiries();
      }
    } catch (err) {
      setGmailError(
        err instanceof Error
          ? err.message
          : 'Google sign-in for Gmail was cancelled or could not complete.'
      );
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleDisconnectGmail = async () => {
    await disconnectGmailGoogle();
    setGmailUser(null);
    setHasGmailToken(false);
    setRecentMails([]);
  };

  const validateFields = (): boolean => {
    setErrorMsg('');
    setSuccessNote('');
    setTicketId('');

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return false;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please describe your question or feedback in at least 10 characters.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;

    // When Gmail OAuth token is active, always confirm before sending email via Gmail API
    if (getInMemoryGmailToken()) {
      setConfirmOpen(true);
      return;
    }

    await submitSupportTicketOnly();
  };

  const submitSupportTicketOnly = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          deliveryMethod: 'support_ticket',
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        ticketId?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Could not submit inquiry right now. Please try again.');
        return;
      }
      setTicketId(data.ticketId || 'RECEIVED');
      setSuccessNote(
        data.message ||
          `Inquiry logged for ${SUPPORT_INQUIRY_EMAIL}. Reference ID: ${data.ticketId || 'RECEIVED'}`
      );
      setMessage('');
    } catch {
      setErrorMsg('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmedGmailSend = async () => {
    setSendingGmail(true);
    setErrorMsg('');
    try {
      const gmailResult = await sendInquiryViaGmail({
        senderName: name.trim(),
        senderEmail: email.trim(),
        topic,
        message: message.trim(),
        source: 'Contact & Inquiry Desk',
      });

      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          deliveryMethod: 'gmail_direct',
          gmailMessageId: gmailResult.id,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ticketId?: string };

      setConfirmOpen(false);
      setTicketId(data.ticketId || gmailResult.id);
      setSuccessNote(
        `Inquiry emailed directly to ${SUPPORT_INQUIRY_EMAIL} via Gmail! (Gmail ID: ${gmailResult.id}${
          data.ticketId ? ` · Ticket: ${data.ticketId}` : ''
        })`
      );
      setMessage('');
      void refreshGmailInquiries();
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof Error && err.message === 'GMAIL_REAUTH_REQUIRED') {
        setHasGmailToken(false);
        setErrorMsg(
          'Your Gmail authorization expired or was revoked. Please click Sign in with Google again.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to send email via Gmail.');
      }
    } finally {
      setSendingGmail(false);
    }
  };

  const emailPreview = buildInquiryEmailPreview({
    senderName: name.trim() || 'GraminArtha User',
    senderEmail: email.trim(),
    topic,
    message: message.trim(),
    source: 'Contact & Inquiry Desk',
  });

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
        <section className="rounded-[24px] border border-slate-200/80 bg-gradient-to-b from-[#dcecf5]/75 to-white p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Support &amp; CSC Help Desk · Gmail Enabled</span>
          </div>
          <h1 className="font-editorial mt-3 text-3xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl">
            Contact &amp; Send Inquiry to Mail
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Questions about DPR formatting, scheme subsidies, Gram One / CSC onboarding, or report
            verification? Send your inquiry directly to{' '}
            <strong className="text-[#4d6839]">{SUPPORT_INQUIRY_EMAIL}</strong> via Gmail or log a
            support ticket below.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-[24px] border border-slate-200/80 bg-[#fafafa] p-6 lg:col-span-5 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#141414]">
                Gmail Inquiry Delivery
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Connect your Google account to send inquiries straight to{' '}
                <strong>{SUPPORT_INQUIRY_EMAIL}</strong> using your Gmail account.
              </p>
            </div>

            {/* Gmail Connection Panel */}
            <div className="rounded-[16px] border border-slate-200 bg-white p-4 space-y-3">
              {hasGmailToken && gmailUser ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#627e4a]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#4d6839]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Gmail Connected
                      </span>
                      <p className="mt-1.5 text-xs font-semibold text-[#141414] break-all">
                        {gmailUser.email}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Ready to email {SUPPORT_INQUIRY_EMAIL}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDisconnectGmail()}
                      title="Disconnect Gmail"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-700">
                    Authorize Gmail to send inquiry emails directly:
                  </p>
                  <GoogleSignInButton
                    onClick={() => void handleConnectGmail()}
                    loading={connectingGmail}
                    className="w-full"
                  />
                  {gmailError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800"
                    >
                      {gmailError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3 rounded-[14px] border border-slate-200 bg-white p-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141414]">Inquiry Recipient Email</p>
                  <a
                    href={`mailto:${SUPPORT_INQUIRY_EMAIL}`}
                    className="mt-0.5 block font-medium text-[#4d6839] hover:underline break-all"
                  >
                    {SUPPORT_INQUIRY_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[14px] border border-slate-200 bg-white p-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141414]">Coverage &amp; Languages</p>
                  <p className="mt-0.5 text-slate-600">
                    All Indian States &amp; Districts · English, ಕನ್ನಡ (Kannada), हिंदी (Hindi)
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#141414]">Send an Inquiry</h2>
              <span className="text-[11px] font-medium text-slate-500">
                To: {SUPPORT_INQUIRY_EMAIL}
              </span>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Kulkarni"
                    className="mt-1.5 min-h-[42px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700">
                    Your Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700">
                  Inquiry Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                >
                  <option value="DPR & Loan Scheme Question">DPR &amp; Loan Scheme Question</option>
                  <option value="Gram One / CSC Operator Support">
                    Gram One / CSC Operator Support
                  </option>
                  <option value="Voice Input / Kannada Audio Feedback">
                    Voice Input / Kannada Audio Feedback
                  </option>
                  <option value="Privacy or Seal Verification Inquiry">
                    Privacy or Seal Verification Inquiry
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or inquiry..."
                  className="mt-1.5 w-full rounded-[12px] border border-slate-200 bg-[#fafafa] p-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800"
                >
                  {errorMsg}
                </p>
              )}

              {ticketId && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-[#627e4a]/35 bg-[#627e4a]/10 px-3.5 py-2.5 text-xs font-semibold text-[#3f552e]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                  <span>{successNote || `Message received! Reference ID: ${ticketId}`}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : hasGmailToken ? (
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : hasGmailToken
                        ? 'Send Inquiry via Gmail'
                        : 'Submit Inquiry Ticket'}
                  </span>
                </button>

                {hasGmailToken && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      if (validateFields()) {
                        void submitSupportTicketOnly();
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[9px] border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                  >
                    Log Ticket Only
                  </button>
                )}

                <a
                  href={buildGmailWebComposeUrl({
                    senderName: name.trim() || 'GraminArtha User',
                    senderEmail: email.trim(),
                    topic,
                    message: message.trim() || 'Hello GraminArtha AI support team,',
                    source: 'Contact & Inquiry Desk',
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[9px] border border-[#627e4a]/35 bg-[#f4f8f1] px-4 py-2 text-xs font-semibold text-[#3f552e] hover:bg-[#e8f0e2]"
                >
                  <span>Compose in Gmail</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </form>
          </section>
        </div>

        {/* Recent Gmail Inquiries Feed (when Gmail OAuth is connected) */}
        {hasGmailToken && gmailUser && (
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Inbox className="h-5 w-5 text-[#4d6839]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#141414]">
                    Recent GraminArtha Gmail Inquiries
                  </h2>
                  <p className="text-xs text-slate-600">
                    Loaded from your connected Gmail account ({gmailUser.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshGmailInquiries()}
                disabled={loadingMails}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#fafafa] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingMails ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>

            {mailFeedError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {mailFeedError}
              </p>
            )}

            {recentMails.length === 0 && !loadingMails && !mailFeedError ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-[#fafafa] p-4 text-xs text-slate-600">
                No GraminArtha inquiry emails found yet in this Gmail mailbox.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {recentMails.map((item) => (
                  <div key={item.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#141414]">{item.subject}</span>
                      <span className="text-[11px] text-slate-500">{item.date}</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      From: {item.from || 'Unknown'} · To: {item.to || SUPPORT_INQUIRY_EMAIL}
                    </p>
                    {item.snippet && <p className="text-slate-700 line-clamp-2">{item.snippet}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <GmailConfirmModal
        open={confirmOpen}
        fromEmail={gmailUser?.email || 'Connected Gmail'}
        toEmail={emailPreview.recipient}
        subject={emailPreview.subject}
        body={emailPreview.body}
        sending={sendingGmail}
        onConfirm={() => void handleConfirmedGmailSend()}
        onCancel={() => {
          if (!sendingGmail) setConfirmOpen(false);
        }}
      />
    </div>
  );
};
