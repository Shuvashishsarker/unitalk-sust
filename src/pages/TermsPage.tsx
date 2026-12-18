import React, { useState } from 'react';
import { ShieldAlert, Lock, Scale, ChevronDown, ChevronUp } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';

type ClauseCategory = 'all' | 'liability' | 'privacy' | 'moderation';

const CLAUSES: Array<{
  id: string;
  category: Exclude<ClauseCategory, 'all'>;
  title: string;
  body: string;
}> = [
  {
    id: 'c1',
    category: 'liability',
    title: '1. 18+ & SUST Student Eligibility',
    body: 'UniTalk SUST is intended exclusively for students, researchers, and alumni (18+) of Shahjalal University of Science & Technology (SUST), Sylhet. Impersonating faculty, staff, or harassing fellow students is strictly prohibited.',
  },
  {
    id: 'c2',
    category: 'liability',
    title: '2. Zero-Tolerance Anti-Dating & Harassment Rule',
    body: 'This is a campus friendship and academic/casual adda space — not a dating app. Unsolicited flirting, M/F or ASL spam, sexual solicitation, hate speech, or doxxing results in immediate pre-send blocking and automated bans.',
  },
  {
    id: 'c3',
    category: 'privacy',
    title: '3. Ephemeral Room RAM & Zero-Snooping',
    body: 'Active 1-on-1 conversations exist exclusively in server RAM. When either user clicks Next or closes the tab, the room message buffer is wiped immediately. Unreported chats are never written to disk.',
  },
  {
    id: 'c4',
    category: 'privacy',
    title: '4. Official SUST Mail Hashing',
    body: 'Verifying @student.sust.edu or @sust.edu is optional and used only to unlock Saved Friends and prevent spam. Emails are transformed via salted SHA-256 hashing so your real email address is never exposed to chat partners.',
  },
  {
    id: 'c5',
    category: 'moderation',
    title: '5. 45-Message Report Capture Only',
    body: 'When a participant triggers Report & Block, only the last 45 messages of that active RAM room are captured for safety review. The pair is immediately disconnected and permanently blocked from rematching.',
  },
  {
    id: 'c6',
    category: 'moderation',
    title: '6. Weighted Automated Ban Escalation',
    body: 'Receiving 5 distinct weighted reports within 24 hours triggers an automatic 30-day ban. Reporter weighting prevents coordinated troll mass-reporting. A 2nd strike results in a permanent ban.',
  },
];

const FAQS = [
  {
    q: 'Why is my @gmail.com rejected when verifying for Saved Friends?',
    a: 'To keep Saved Friends 100% authentic to SUST, personal email providers (@gmail.com, @yahoo.com, etc.) are blocked. Use your official @student.sust.edu or @sust.edu address. Guest chatting still works anonymously without any email.',
  },
  {
    q: 'Can admins or partners read my unreported conversations?',
    a: 'No. Unreported chat rooms live strictly in volatile server RAM and are cleared the moment you click Next or close the tab. Only reported chats capture the last 45 messages.',
  },
  {
    q: 'Why did I get a Bangladesh-only IP warning inside SUST/Sylhet?',
    a: 'When BD-only IP protection is enabled in production, VPNs, Cloudflare WARP (1.1.1.1), or Apple iCloud Private Relay can route your IP outside Bangladesh. Disable VPN/WARP/Private Relay and refresh.',
  },
  {
    q: 'When can I share my Instagram, Telegram, or phone number?',
    a: 'Stage 0 blocks phone numbers, links, and @handles automatically to stop spam and doxxing. If both SUSTians mutually agree to reveal their Social Handle in the Reveal Modal, contact sharing unlocks for that room.',
  },
];

export const TermsPage: React.FC = () => {
  const { lang } = useApp();
  const [clauseFilter, setClauseFilter] = useState<ClauseCategory>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visibleClauses = CLAUSES.filter(
    (c) => clauseFilter === 'all' || c.category === clauseFilter
  );

  return (
    <Layout>
      <div className="mx-auto max-w-5xl px-4 py-10 space-y-10">
        {/* Header */}
        <div className="space-y-2">
          <span className="rounded-full bg-[var(--accent-soft)] border border-[var(--border-strong)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]">
            SUST Campus Safety Policy &amp; Terms · 2026
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            {lang === 'bn' ? 'নিয়মকানুন ও প্রাইভেসি পলিসি' : 'Rules, Safety & Privacy'}
          </h1>
          <p className="text-sm text-secondary max-w-2xl">
            {lang === 'bn'
              ? 'সাস্টের সবার জন্য নিরাপদ, সম্মানজনক ও প্রাইভেসি-ফার্স্ট আড্ডা নিশ্চিত করতে আমাদের নীতিমালা।'
              : 'Clear, transparent rules that keep UniTalk SUST safe, anonymous, and completely free of dating spam.'}
          </p>
        </div>

        {/* 3 Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Lock,
              title: 'Zero-Snooping Privacy',
              desc: 'Unreported chats stay in RAM and evaporate on disconnect. SUST emails are cryptographically hashed.',
            },
            {
              icon: ShieldAlert,
              title: 'Anti-Dating & Clean Adda',
              desc: 'M/F probes, ASL spam, Bangla/Banglish profanity, and Stage 0 contact drops are blocked pre-send.',
            },
            {
              icon: Scale,
              title: 'Fair Weighted Moderation',
              desc: '5 distinct weighted reports in 24h = 30-day auto ban; 2nd strike = permanent ban. Resistant to troll brigades.',
            },
          ].map((c) => (
            <div key={c.title} className="surface-card rounded-2xl p-5 space-y-2">
              <c.icon className="h-5 w-5 text-[var(--accent-text)]" />
              <h3 className="font-extrabold text-sm">{c.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* 4-Stage Automated Safety Pipeline */}
        <section className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-extrabold">4-Stage Automated Safety Pipeline</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '01', title: 'Pre-Send Filter', desc: 'Blocks profanity, M/F spam, & Stage 0 phone/links before send.' },
              { step: '02', title: 'Report Capture', desc: 'Report & Block snapshots only the last 45 RAM messages.' },
              { step: '03', title: 'Weighted Auto-Ban', desc: '5 distinct weighted reports in 24h triggers an auto 30-day ban.' },
              { step: '04', title: 'Escalation', desc: 'A 2nd moderation strike results in a permanent ban.' },
            ].map((stage) => (
              <div key={stage.step} className="surface-card-2 rounded-2xl p-4 space-y-1.5">
                <span className="text-[11px] font-black text-[var(--accent-text)]">
                  STAGE {stage.step}
                </span>
                <div className="font-bold text-sm">{stage.title}</div>
                <p className="text-xs text-muted">{stage.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Filterable 6 Clauses */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Policy Clauses</h2>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'All (6)'],
                  ['liability', 'Liability (2)'],
                  ['privacy', 'Privacy (2)'],
                  ['moderation', 'Moderation (2)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setClauseFilter(key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    clauseFilter === key
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleClauses.map((clause) => (
              <div key={clause.id} className="surface-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm">{clause.title}</h3>
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-text)]">
                    {clause.category}
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">{clause.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Single-Open FAQ Accordions */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold">Frequently Asked Questions</h2>
          <div className="space-y-2.5">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="surface-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-sm cursor-pointer hover:bg-[var(--bg-surface-2)]/60"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-muted shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-secondary leading-relaxed border-t border-[var(--border-subtle)] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Layout>
  );
};
