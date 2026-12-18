import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, X, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SustMailVerifyModal: React.FC = () => {
  const { verifyModalOpen, setVerifyModalOpen, lang, profile, refreshAuthProfile } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!verifyModalOpen) return null;

  const resetAndClose = () => {
    setVerifyModalOpen(false);
    setStep('email');
    setCode('');
    setDevCodeHint(null);
    setError(null);
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/sust-mail/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          departmentCode: profile.departmentCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to validate SUST email.');
      } else {
        setStep('code');
        if (data.devCode) {
          setDevCodeHint(data.devCode);
          setCode(data.devCode);
        }
      }
    } catch {
      setError('Server unreachable. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/sust-mail/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Verification failed.');
      } else {
        await refreshAuthProfile();
        resetAndClose();
        navigate('/auth-complete');
      }
    } catch {
      setError('Server unreachable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">
              {lang === 'bn' ? 'অফিসিয়াল SUST মেইল ভেরিফিকেশন' : 'Verify Official SUST Mail'}
            </h2>
            <p className="text-xs text-muted">
              @student.sust.edu · @sust.edu
            </p>
          </div>
        </div>

        <div className="mb-4 rounded-xl bg-[var(--bg-surface-2)] p-3 text-xs text-secondary flex items-start gap-2.5 border border-[var(--border-subtle)]">
          <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-text)]" />
          <span>
            {lang === 'bn'
              ? 'আপনার ইমেইল ক্রিপ্টোগ্রাফিকভাবে হ্যাশ করে সংরক্ষণ করা হয় — চ্যাট পার্টনার কখনোই আপনার আসল ইমেইল দেখতে পারবে না। ব্যক্তিগত @gmail.com গ্রহণ করা হয় না।'
              : 'Your SUST email is stored cryptographically hashed — chat partners never see your email address. Personal @gmail.com accounts are strictly blocked.'}
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/15 border border-red-500/40 p-3 text-xs text-red-300 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">
                {lang === 'bn' ? 'আপনার অফিসিয়াল SUST ইমেইল' : 'Your Official SUST Google Workspace Email'}
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="2021331001@student.sust.edu"
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] pl-10 pr-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                {lang === 'bn'
                  ? 'অনুমোদিত ডোমেইন: @student.sust.edu অথবা @sust.edu'
                  : 'Allowed domains: @student.sust.edu or @sust.edu'}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-accent w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
            >
              {loading
                ? lang === 'bn'
                  ? 'যাচাই হচ্ছে...'
                  : 'Validating...'
                : lang === 'bn'
                ? 'ভেরিফিকেশন কোড পাঠান'
                : 'Continue with SUST Mail'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            {devCodeHint && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 p-3 text-xs text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    {lang === 'bn' ? 'লোকাল ডেভ মোড কোড:' : 'Local Dev Mode Code:'}{' '}
                    <span className="font-mono text-sm underline">{devCodeHint}</span>
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    {lang === 'bn'
                      ? 'প্রোডাকশনে Google Workspace OAuth / SMTP কোড ব্যবহৃত হবে।'
                      : 'In production with GOOGLE_CLIENT_ID set, Google Workspace OAuth verifies directly.'}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-secondary mb-1.5">
                {lang === 'bn' ? '৬-ডিজিট ভেরিফিকেশন কোড' : '6-Digit Verification Code'}
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-center font-mono text-lg tracking-[0.35em] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('email')}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] py-2.5 text-sm font-medium text-secondary hover:bg-[var(--bg-surface-2)] cursor-pointer"
              >
                {lang === 'bn' ? 'পিছনে যান' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-accent flex-[2] rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
              >
                {loading
                  ? lang === 'bn'
                    ? 'ভেরিফাই হচ্ছে...'
                    : 'Verifying...'
                  : lang === 'bn'
                  ? 'ভেরিফাই সম্পন্ন করুন'
                  : 'Verify SUST Mail'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
