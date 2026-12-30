'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { fmtINR, PROJECT_NAME } from '@/data/skyline';
import { useExplorerStore } from '@/store/useExplorerStore';

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');

export function EnquireModal() {
  const open = useExplorerStore((s) => s.enquireOpen);
  const unit = useExplorerStore((s) => s.enquireUnit);
  const floor = useExplorerStore((s) => s.floor);
  const close = useExplorerStore((s) => s.closeEnquire);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [message, setMessage] = useState('');
  const [gotcha, setGotcha] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMode, setResultMode] = useState<'email_sent' | 'demo' | null>(null);

  if (!open) return null;

  const floorLabel = unit
    ? `Floor ${unit.f}`
    : floor
      ? `Floor ${floor}`
      : 'Any floor';
  const flatLabel = unit
    ? `Flat ${unit.flatNo} (Unit ${unit.id})`
    : floor
      ? 'Not selected yet'
      : 'General enquiry';
  const summaryLabel = unit
    ? `${unit.T.name} · ${unit.T.area} · ${fmtINR(unit.totalRupees)} (demo)`
    : `${PROJECT_NAME} — VRconstructS Demo Project`;

  const resetAndClose = () => {
    setError(null);
    setResultMode(null);
    setSubmitting(false);
    close();
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !phone.trim() || !email.trim()) {
      setError('Please enter your name, phone number, and email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: `${PROJECT_NAME} (Demo Project)`,
          floor: floorLabel,
          flat: flatLabel,
          unit_summary: summaryLabel,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          preferred_date: preferredDate || 'Flexible',
          message: message.trim(),
          page_url: typeof window !== 'undefined' ? window.location.href : '',
          _gotcha: gotcha,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not submit enquiry. Please try again.');
        setSubmitting(false);
        return;
      }
      setResultMode(data?.mode === 'email_sent' ? 'email_sent' : 'demo');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080705]/75 p-4 backdrop-blur-sm"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-[520px] max-h-[90dvh] overflow-auto rounded-2xl border border-[#d4af6a]/35 bg-[#1b1713] p-5 sm:p-6 shadow-[0_28px_72px_rgba(0,0,0,0.62)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#d4af6a]/15 pb-3">
          <div>
            <h3 className="font-serif text-[26px] font-semibold leading-tight text-[#fbf7f0]">
              {unit
                ? `Enquire About Flat ${unit.flatNo}`
                : floor
                  ? `Enquire About Floor ${floor}`
                  : 'Enquire About This Project'}
            </h3>
            <p className="mt-1 text-xs text-[#847766]">
              VRconstructS · {PROJECT_NAME} (Demo Project)
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4af6a]/20 px-3 py-1.5 text-xs font-semibold text-[#f4eee4] hover:border-[#d4af6a]/50 hover:bg-[#d4af6a]/10"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>

        {resultMode ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#d4af6a]" />
            <h4 className="font-serif text-[28px] font-semibold text-[#e3c386]">
              {resultMode === 'email_sent' ? 'Enquiry Sent' : 'Demo Submission Captured'}
            </h4>
            <p className="mx-auto mt-2 max-w-[380px] text-[13px] leading-relaxed text-[#afa290]">
              {resultMode === 'email_sent'
                ? `Thank you, ${name}. Your enquiry for ${flatLabel} (${floorLabel}) has been sent to VRconstructS.`
                : `Your enquiry for ${flatLabel} (${floorLabel}) passed validation in demo mode. Add RESEND_API_KEY and ENQUIRY_TO_EMAIL in .env.local to deliver emails to your inbox.`}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="btn-gold mt-5 rounded-lg px-6 py-2.5 text-xs"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]">
                  Selected Floor
                </label>
                <input
                  readOnly
                  value={floorLabel}
                  className="w-full rounded-lg border border-[#d4af6a]/30 bg-[#d4af6a]/[0.07] px-3 py-2 text-[13px] font-bold text-[#e3c386] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]">
                  Selected Flat
                </label>
                <input
                  readOnly
                  value={flatLabel}
                  className="w-full rounded-lg border border-[#d4af6a]/30 bg-[#d4af6a]/[0.07] px-3 py-2 text-[13px] font-bold text-[#e3c386] outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]">
                  Unit Summary (Sample)
                </label>
                <input
                  readOnly
                  value={summaryLabel}
                  className="w-full rounded-lg border border-[#d4af6a]/30 bg-[#d4af6a]/[0.07] px-3 py-2 text-[13px] font-semibold text-[#e3c386] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="efName"
                  className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]"
                >
                  Full Name *
                </label>
                <input
                  id="efName"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-[#d4af6a]/20 bg-[#0c0a08]/60 px-3 py-2 text-[13.5px] text-[#fbf7f0] outline-none focus:border-[#d4af6a] focus:ring-2 focus:ring-[#d4af6a]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="efPhone"
                  className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]"
                >
                  Phone / WhatsApp *
                </label>
                <input
                  id="efPhone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-[#d4af6a]/20 bg-[#0c0a08]/60 px-3 py-2 text-[13.5px] text-[#fbf7f0] outline-none focus:border-[#d4af6a] focus:ring-2 focus:ring-[#d4af6a]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="efEmail"
                  className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]"
                >
                  Email *
                </label>
                <input
                  id="efEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#d4af6a]/20 bg-[#0c0a08]/60 px-3 py-2 text-[13.5px] text-[#fbf7f0] outline-none focus:border-[#d4af6a] focus:ring-2 focus:ring-[#d4af6a]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="efDate"
                  className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]"
                >
                  Preferred Call / Visit Date
                </label>
                <input
                  id="efDate"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-lg border border-[#d4af6a]/20 bg-[#0c0a08]/60 px-3 py-2 text-[13.5px] text-[#fbf7f0] outline-none focus:border-[#d4af6a] focus:ring-2 focus:ring-[#d4af6a]/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="efMsg"
                  className="mb-1 block text-[11px] font-bold tracking-[0.03em] text-[#afa290]"
                >
                  Message or Questions
                </label>
                <textarea
                  id="efMsg"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about a similar 3D walkthrough for your project, pricing, or layout options…"
                  className="min-h-[72px] w-full resize-y rounded-lg border border-[#d4af6a]/20 bg-[#0c0a08]/60 px-3 py-2 text-[13.5px] text-[#fbf7f0] outline-none focus:border-[#d4af6a] focus:ring-2 focus:ring-[#d4af6a]/20"
                />
              </div>
            </div>

            {/* Spam honeypot */}
            <div className="sr-only" aria-hidden="true">
              <label>
                Leave blank
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={gotcha}
                  onChange={(e) => setGotcha(e.target.value)}
                />
              </label>
            </div>

            {error && (
              <div className="mt-3 rounded-lg border border-[#e27d6e]/40 bg-[#e27d6e]/15 px-3 py-2 text-xs text-[#f4b3a9]">
                {error}
              </div>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-[#847766]">
              Your details are used only to respond to this enquiry.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              {WHATSAPP_NUMBER ? (
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hi VRconstructS, I'd like to enquire about ${flatLabel} (${floorLabel}) in ${PROJECT_NAME}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#68c08a]/40 bg-[#68c08a]/12 px-3.5 py-2 text-xs font-semibold text-[#8ed6aa] hover:bg-[#68c08a]/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Enquiry
                </a>
              ) : (
                <span />
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="rounded-lg border border-[#d4af6a]/20 px-4 py-2 text-xs font-semibold text-[#f4eee4] hover:border-[#d4af6a]/45 hover:bg-[#d4af6a]/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold rounded-lg px-5 py-2 text-xs"
                >
                  {submitting ? 'Sending…' : 'Send Enquiry'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
