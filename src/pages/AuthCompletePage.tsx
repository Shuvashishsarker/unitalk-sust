import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, MessageCircle, Users } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';

export const AuthCompletePage: React.FC = () => {
  const { lang, profile } = useApp();
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="surface-card rounded-3xl p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold">
              {lang === 'bn' ? 'SUST Mail Verified হয়েছে!' : 'SUST Mail Verified!'}
            </h1>
            <p className="text-xs text-secondary leading-relaxed">
              {lang === 'bn'
                ? `আপনার অফিসিয়াল (${profile.emailDomain || 'student.sust.edu'}) পরিচয় হ্যাশ করে ভেরিফাই করা হয়েছে। এখন আপনি Add Friend এবং Saved Friends ব্যবহার করতে পারবেন।`
                : `Your official SUST Workspace domain (${profile.emailDomain || 'student.sust.edu'}) is verified and hashed. Add Friend and Saved Friends are now unlocked.`}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="btn-accent flex-1 rounded-xl py-3 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Back to Chat</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/buddies')}
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-3 text-xs font-bold text-secondary hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users className="h-4 w-4" />
              <span>Saved Friends</span>
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
};
