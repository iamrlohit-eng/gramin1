import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, MapPin, MessageSquare, Send } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('DPR & Loan Scheme Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [ticketId, setTicketId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setTicketId('');

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim().includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please describe your question or feedback in at least 10 characters.');
      return;
    }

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
        }),
      });
      const data = (await res.json()) as { ok?: boolean; ticketId?: string; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Could not submit inquiry right now. Please try again.');
        return;
      }
      setTicketId(data.ticketId || 'RECEIVED');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setErrorMsg('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 space-y-6">
        <section className="rounded-[24px] border border-slate-200/80 bg-gradient-to-b from-[#dcecf5]/75 to-white p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Support &amp; CSC Help Desk</span>
          </div>
          <h1 className="font-editorial mt-3 text-3xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl">
            Contact GraminArtha AI
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Questions about DPR formatting, Gram One / CSC centre onboarding, scheme updates, or
            privacy requests? Reach our team directly below.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-[24px] border border-slate-200/80 bg-[#fafafa] p-6 lg:col-span-5 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#141414]">Direct Channels</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                We typically respond to entrepreneur and CSC operator support inquiries within 1–2
                working days.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3 rounded-[14px] border border-slate-200 bg-white p-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141414]">Support Email</p>
                  <a
                    href="mailto:iamrlohit@gmail.com"
                    className="mt-0.5 block font-medium text-[#4d6839] hover:underline"
                  >
                    iamrlohit@gmail.com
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
            <h2 className="font-display text-base font-bold text-[#141414]">Send a Message</h2>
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
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                >
                  <option value="DPR & Loan Scheme Question">DPR &amp; Loan Scheme Question</option>
                  <option value="Gram One / CSC Operator Support">Gram One / CSC Operator Support</option>
                  <option value="Voice Input / Kannada Audio Feedback">Voice Input / Kannada Audio Feedback</option>
                  <option value="Privacy or Seal Verification Inquiry">Privacy or Seal Verification Inquiry</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or suggestion..."
                  className="mt-1.5 w-full rounded-[12px] border border-slate-200 bg-[#fafafa] p-3.5 text-sm text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800">
                  {errorMsg}
                </p>
              )}

              {ticketId && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-[#627e4a]/35 bg-[#627e4a]/10 px-3.5 py-2.5 text-xs font-semibold text-[#3f552e]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                  <span>Message received! Reference ID: {ticketId}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{submitting ? 'Sending...' : 'Send Inquiry'}</span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};
