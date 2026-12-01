import React from 'react';
import { Loader2, Mail, ShieldAlert, X } from 'lucide-react';

interface GmailConfirmModalProps {
  open: boolean;
  fromEmail: string;
  toEmail: string;
  subject: string;
  body: string;
  sending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const GmailConfirmModal: React.FC<GmailConfirmModalProps> = ({
  open,
  fromEmail,
  toEmail,
  subject,
  body,
  sending,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-confirm-title"
    >
      <div className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#627e4a]/12 text-[#4d6839]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="gmail-confirm-title" className="font-display text-base font-bold text-[#141414]">
                Confirm Sending Inquiry via Gmail
              </h2>
              <p className="text-xs text-slate-600">
                Please review the details before sending this email from your Gmail account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 rounded-[14px] border border-slate-200 bg-[#fafafa] p-3.5 text-xs">
          <div className="flex flex-wrap gap-1.5">
            <span className="font-semibold text-slate-500">From:</span>
            <span className="font-medium text-[#141414]">{fromEmail || 'Connected Gmail'}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="font-semibold text-slate-500">To:</span>
            <span className="font-semibold text-[#4d6839]">{toEmail}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="font-semibold text-slate-500">Subject:</span>
            <span className="font-medium text-[#141414]">{subject}</span>
          </div>
          <div className="border-t border-slate-200 pt-2">
            <p className="font-semibold text-slate-500 mb-1">Email Preview:</p>
            <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
              {body}
            </pre>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Clicking <strong>Confirm &amp; Send Email</strong> authorizes Gmail to transmit this
            inquiry directly to {toEmail}.
          </span>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            className="min-h-[40px] rounded-[9px] border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={sending}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4d6839] cursor-pointer disabled:opacity-60"
          >
            {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{sending ? 'Sending via Gmail...' : 'Confirm & Send Email'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
