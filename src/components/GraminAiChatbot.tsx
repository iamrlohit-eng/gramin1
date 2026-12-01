import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  buildInquiryEmailPreview,
  connectGmailWithGoogle,
  getInMemoryGmailToken,
  sendInquiryViaGmail,
  subscribeGmailAuthState,
  SUPPORT_INQUIRY_EMAIL,
} from '../lib/gmailWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GmailConfirmModal } from './GmailConfirmModal';
import type { User as FirebaseUser } from 'firebase/auth';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export const GraminAiChatbot: React.FC = () => {
  const { language, t } = useLanguage();
  const { session } = useAuth();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  // Inline Inquiry-to-Mail mode inside chatbot
  const [showInquiryMode, setShowInquiryMode] = useState(false);
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqError, setInqError] = useState('');
  const [inqSuccess, setInqSuccess] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  // Firebase Workspace Gmail Auth state (strictly in-memory access token)
  const [gmailUser, setGmailUser] = useState<FirebaseUser | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState(Boolean(getInMemoryGmailToken()));
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sendingGmail, setSendingGmail] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub = subscribeGmailAuthState((user) => {
      setGmailUser(user);
      setHasGmailToken(Boolean(getInMemoryGmailToken()));
      if (user?.email) {
        setInqEmail((prev) => prev || user.email || '');
      }
      if (user?.displayName) {
        setInqName((prev) => prev || user.displayName || '');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (session?.operatorEmail && !inqEmail) {
      setInqEmail(session.operatorEmail);
    }
    if (session?.operatorName && !inqName) {
      setInqName(session.operatorName);
    }
  }, [session, inqEmail, inqName]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, sendingChat]);

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || sendingChat) return;

    setChatError('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: question,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSendingChat(true);

    try {
      const res = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        credentials: 'include',
        redirect: 'manual',
        body: JSON.stringify({
          message: question,
          language,
          pageContext: location.pathname,
          history: messages.slice(-10).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      if (res.type === 'opaqueredirect' || res.status === 0) {
        setChatError('Preview session expired. Please refresh the page and try again.');
        return;
      }

      const rawText = await res.text().catch(() => '');
      let data: { ok?: boolean; reply?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { ok?: boolean; reply?: string; error?: string };
        } catch {
          data = { error: `Unexpected server response (HTTP ${res.status}).` };
        }
      }

      if (!res.ok || !data.reply) {
        setChatError(data.error || 'Gramin AI could not reply right now. Please try again.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply || '',
        },
      ]);
    } catch {
      setChatError('Network error reaching Gramin AI. Please check your connection.');
    } finally {
      setSendingChat(false);
    }
  };

  const handleOpenInquiryMode = () => {
    setInqError('');
    setInqSuccess('');
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.text;
    if (!inqMessage && lastUserMessage) {
      setInqMessage(`Question from Gramin AI chat: ${lastUserMessage}`);
    }
    setHasGmailToken(Boolean(getInMemoryGmailToken()));
    setShowInquiryMode(true);
  };

  const handleConnectGmail = async () => {
    setInqError('');
    setConnectingGmail(true);
    try {
      const { user, accessToken } = await connectGmailWithGoogle();
      setGmailUser(user);
      setHasGmailToken(Boolean(accessToken));
      if (user.email && !inqEmail) setInqEmail(user.email);
      if (user.displayName && !inqName) setInqName(user.displayName);
    } catch (err) {
      setInqError(
        err instanceof Error
          ? err.message
          : 'Google sign-in for Gmail was cancelled or could not complete.'
      );
    } finally {
      setConnectingGmail(false);
    }
  };

  const validateInquiryFields = (): boolean => {
    setInqError('');
    setInqSuccess('');
    if (inqName.trim().length < 2) {
      setInqError('Please enter your name (at least 2 characters).');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inqEmail.trim())) {
      setInqError('Please enter a valid email address.');
      return false;
    }
    if (inqMessage.trim().length < 10) {
      setInqError('Please write at least 10 characters describing your inquiry.');
      return false;
    }
    return true;
  };

  const handleRequestGmailConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateInquiryFields()) return;
    if (!getInMemoryGmailToken()) {
      setInqError('Please sign in with Google above to authorize Gmail sending, or log a ticket.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmedGmailSend = async () => {
    setSendingGmail(true);
    setInqError('');
    try {
      const gmailResult = await sendInquiryViaGmail({
        senderName: inqName.trim(),
        senderEmail: inqEmail.trim(),
        topic: 'Gramin AI Chat Inquiry',
        message: inqMessage.trim(),
        source: `Gramin AI Chatbot (${location.pathname})`,
      });

      // Also log inquiry ticket metadata on backend
      const ticketRes = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        body: JSON.stringify({
          name: inqName.trim(),
          email: inqEmail.trim(),
          topic: 'Gramin AI Chat Inquiry',
          message: inqMessage.trim(),
          deliveryMethod: 'gmail_direct',
          gmailMessageId: gmailResult.id,
        }),
      });
      const ticketData = (await ticketRes.json().catch(() => ({}))) as { ticketId?: string };

      setConfirmOpen(false);
      setInqSuccess(
        `Sent to ${SUPPORT_INQUIRY_EMAIL} via Gmail! (Gmail ID: ${gmailResult.id}${
          ticketData.ticketId ? `, Ref: ${ticketData.ticketId}` : ''
        })`
      );
      setInqMessage('');
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof Error && err.message === 'GMAIL_REAUTH_REQUIRED') {
        setHasGmailToken(false);
        setInqError('Your Gmail authorization expired. Please click Sign in with Google again.');
      } else {
        setInqError(err instanceof Error ? err.message : 'Unable to send Gmail inquiry.');
      }
    } finally {
      setSendingGmail(false);
    }
  };

  const handleLogTicketOnly = async () => {
    if (!validateInquiryFields()) return;
    setSubmittingInquiry(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GraminArthaApp',
        },
        body: JSON.stringify({
          name: inqName.trim(),
          email: inqEmail.trim(),
          topic: 'Gramin AI Chat Inquiry',
          message: inqMessage.trim(),
          deliveryMethod: 'support_ticket',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; ticketId?: string; error?: string };
      if (!res.ok || !data.ok) {
        setInqError(data.error || 'Could not log inquiry right now.');
        return;
      }
      setInqSuccess(`Inquiry ticket ${data.ticketId || ''} logged for ${SUPPORT_INQUIRY_EMAIL}.`);
      setInqMessage('');
    } catch {
      setInqError('Network error while logging inquiry.');
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const emailPreview = buildInquiryEmailPreview({
    senderName: inqName.trim() || 'GraminArtha User',
    senderEmail: inqEmail.trim(),
    topic: 'Gramin AI Chat Inquiry',
    message: inqMessage.trim(),
    source: `Gramin AI Chatbot (${location.pathname})`,
  });

  const quickPrompts = [t.chatbotQuick1, t.chatbotQuick2, t.chatbotQuick3, t.chatbotQuick4];

  return (
    <>
      <div className="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end">
        {isOpen && (
          <section
            aria-label={t.chatbotTitle}
            className="mb-3 flex max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-2xl sm:w-[400px]"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-[#eef5e9] via-white to-[#dcecf5]/70 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4d6839] text-white shadow-xs">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-[#141414] leading-tight">
                    {t.chatbotTitle}
                  </h2>
                  <p className="text-[11px] text-slate-600 leading-tight">{t.chatbotSubtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && !showInquiryMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setChatError('');
                    }}
                    title="Clear conversation"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Gramin AI chat"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {showInquiryMode ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowInquiryMode(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4d6839] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to Gramin AI Chat</span>
                  </button>
                  <Link
                    to="/contact"
                    onClick={() => setIsOpen(false)}
                    className="text-[11px] font-medium text-slate-500 hover:text-[#141414] underline"
                  >
                    Full Inquiry Desk
                  </Link>
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#fafafa] p-3 text-xs">
                  <p className="font-semibold text-[#141414]">
                    Send Inquiry to <span className="text-[#4d6839]">{SUPPORT_INQUIRY_EMAIL}</span>
                  </p>
                  <div className="mt-2">
                    {hasGmailToken && gmailUser ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#627e4a]/35 bg-[#627e4a]/10 px-2.5 py-1.5 text-[11px] text-[#3f552e]">
                        <span className="truncate font-semibold">
                          Gmail Connected: {gmailUser.email}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-600">
                          Sign in with Google to email directly via Gmail, or submit a support
                          ticket below.
                        </p>
                        <GoogleSignInButton
                          onClick={handleConnectGmail}
                          loading={connectingGmail}
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <form onSubmit={handleRequestGmailConfirm} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3 py-2 text-xs text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={inqEmail}
                    onChange={(e) => setInqEmail(e.target.value)}
                    placeholder="Your Email (for reply)"
                    className="w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3 py-2 text-xs text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    required
                    maxLength={2000}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Describe your inquiry..."
                    className="w-full rounded-[9px] border border-slate-200 bg-[#fafafa] p-3 text-xs text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />

                  {inqError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-800"
                    >
                      {inqError}
                    </p>
                  )}

                  {inqSuccess && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-[#627e4a]/35 bg-[#627e4a]/10 px-3 py-2 text-[11px] font-semibold text-[#3f552e]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#627e4a]" aria-hidden="true" />
                      <span>{inqSuccess}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {hasGmailToken && (
                      <button
                        type="submit"
                        className="flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] bg-[#1e1e1e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4d6839] cursor-pointer"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send via Gmail</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLogTicketOnly}
                      disabled={submittingInquiry}
                      className="flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                    >
                      {submittingInquiry && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      <span>Log Inquiry Ticket</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                {/* Messages Body */}
                <div className="flex-1 space-y-3 overflow-y-auto bg-[#fcfdfb] p-4">
                  <div className="rounded-[14px] border border-[#627e4a]/25 bg-[#f4f8f1] p-3 text-xs leading-relaxed text-[#1f2937]">
                    {t.chatbotGreeting}
                  </div>

                  {messages.length === 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Quick Questions
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {quickPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => sendQuestion(prompt)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-[#627e4a] hover:bg-[#f8faf6] cursor-pointer"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap rounded-[14px] px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#1e1e1e] text-white'
                            : 'border border-slate-200 bg-white text-slate-800 shadow-2xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}

                  {sendingChat && (
                    <div className="flex justify-start">
                      <div className="inline-flex items-center gap-2 rounded-[14px] border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4d6839]" aria-hidden="true" />
                        <span>Gramin AI is thinking...</span>
                      </div>
                    </div>
                  )}

                  {chatError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{chatError}</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Escalate to Gmail Footer */}
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-3.5 py-2">
                  <span className="text-[11px] text-slate-500">Need human help?</span>
                  <button
                    type="button"
                    onClick={handleOpenInquiryMode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#627e4a]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4d6839] hover:bg-[#f4f8f1] cursor-pointer"
                  >
                    <Mail className="h-3 w-3" aria-hidden="true" />
                    <span>{t.chatbotEmailBtn}</span>
                  </button>
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendQuestion(input);
                  }}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                >
                  <input
                    type="text"
                    value={input}
                    maxLength={1500}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t.chatbotPlaceholder}
                    className="min-h-[40px] flex-1 rounded-[10px] border border-slate-200 bg-[#fafafa] px-3 text-xs text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat || !input.trim()}
                    aria-label="Send question to Gramin AI"
                    className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[10px] bg-[#1e1e1e] text-white transition-colors hover:bg-[#4d6839] cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </>
            )}
          </section>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#4d6839]/30 bg-[#1e1e1e] px-4 py-2.5 text-sm font-semibold text-white shadow-xl transition-all hover:bg-[#4d6839] cursor-pointer"
        >
          <MessageSquare className="h-4 w-4 text-[#a3d977]" aria-hidden="true" />
          <span>{t.chatbotOpenBtn}</span>
        </button>
      </div>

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
    </>
  );
};
