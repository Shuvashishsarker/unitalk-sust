import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Users, Trash2, MessageCircle, Lock } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import type { SavedBuddy } from '@shared/types';

export const BuddiesPage: React.FC = () => {
  const { lang, profile, setVerifyModalOpen } = useApp();
  const navigate = useNavigate();

  const [buddies, setBuddies] = useState<SavedBuddy[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBuddies = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/buddies', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setBuddies(data.buddies || []);
      } else {
        setBuddies([]);
      }
    } catch {
      setBuddies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile.verifiedSustMail) {
      void loadBuddies();
    } else {
      setLoading(false);
    }
  }, [profile.verifiedSustMail]);

  const removeBuddy = async (id: string) => {
    const res = await fetch(`/api/buddies/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      setBuddies((prev) => prev.filter((b) => b.id !== id));
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
              <Users className="h-7 w-7 text-[var(--accent-text)]" />
              <span>{lang === 'bn' ? 'সেভড সাস্ট ফ্রেন্ডস' : 'Saved SUST Friends'}</span>
            </h1>
            <p className="text-xs text-muted mt-1">
              {lang === 'bn'
                ? 'অফিসিয়াল @student.sust.edu ভেরিফিকেশনের মাধ্যমে নিরাপদ ফ্রেন্ড লিস্ট।'
                : 'Verified SUSTian connections unlocked via official @student.sust.edu verification.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/chat')}
            className="btn-accent rounded-xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Back to Chat</span>
          </button>
        </div>

        {!profile.verifiedSustMail ? (
          <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-4 max-w-xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-extrabold">
              {lang === 'bn'
                ? 'Saved Friends-এর জন্য SUST মেইল ভেরিফাই করুন'
                : 'Verify SUST Mail for Saved Friends'}
            </h2>
            <p className="text-xs text-secondary leading-relaxed max-w-md mx-auto">
              {lang === 'bn'
                ? 'গেস্ট হিসেবে অ্যানোনিমাস চ্যাট ফ্রি, তবে ফ্রেন্ড সেভ করতে অফিসিয়াল @student.sust.edu বা @sust.edu ইমেইল ভেরিফাই করতে হবে। ব্যক্তিগত @gmail.com ব্লকড এবং আপনার ইমেইল হ্যাশ করে রাখা হয়।'
                : 'Anonymous guest chatting needs no account, but adding & viewing Saved Friends requires one-time verification with your official @student.sust.edu or @sust.edu mail (personal @gmail.com is blocked).'}
            </p>
            <button
              type="button"
              onClick={() => setVerifyModalOpen(true)}
              className="btn-accent rounded-xl px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Verify with Official SUST Mail (@student.sust.edu)</span>
            </button>
          </div>
        ) : loading ? (
          <div className="surface-card rounded-2xl p-8 text-center text-xs text-muted">
            Loading your verified SUST friends...
          </div>
        ) : buddies.length === 0 ? (
          <div className="surface-card rounded-3xl p-8 text-center space-y-3">
            <div className="text-3xl">🦉🤝🐼</div>
            <h2 className="text-base font-extrabold">No Saved SUST Friends Yet</h2>
            <p className="text-xs text-muted max-w-md mx-auto">
              When you click <strong>Add Friend</strong> during a live SUST chat, your verified
              campus buddies appear here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="btn-accent rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              Find a SUSTian to Chat
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {buddies.map((b) => (
              <div
                key={b.id}
                className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] text-2xl shrink-0">
                    {b.mascotEmoji}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-sm truncate">
                        {b.nickname || b.mascotName}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          b.online ? 'bg-emerald-400' : 'bg-slate-500'
                        }`}
                      />
                    </div>
                    <div className="text-xs text-muted truncate">
                      {b.departmentCode} · {b.studyYear || 'SUST'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void removeBuddy(b.id)}
                  title="Remove friend"
                  className="rounded-xl border border-[var(--border-subtle)] p-2 text-muted hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
