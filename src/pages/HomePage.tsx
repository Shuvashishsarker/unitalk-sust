import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Lock,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Flame,
  EyeOff,
  Users,
  Cpu,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { getCopy } from '@shared/i18n';
import {
  POPULAR_DEPARTMENTS,
  SUST_DEPARTMENTS,
  SUST_LANDMARKS_MARQUEE,
  SUST_MOODS,
  getDepartmentByCode,
} from '@shared/sustData';
import type { MoodKey } from '@shared/types';

const HERO_SCENARIOS = [
  { left: '🦉', leftTag: 'CSE · IICT', right: '🐼', rightTag: 'ARC · Bldg A', pill: '100% Anonymous' },
  { left: '🦊', leftTag: 'EEE · SUST', right: '🐱', rightTag: 'ECO · Bldg C', pill: 'Vibe Set · RAM Only' },
  { left: '🐧', leftTag: 'SWE · Batch 22', right: '🦦', rightTag: 'PHY · Bldg A', pill: 'Anti-Dating Shield On' },
  { left: '🐻', leftTag: 'BBA · SUST', right: '🐰', rightTag: 'BMB · Bldg E', pill: 'Selective Reveal Ready' },
];

export const HomePage: React.FC = () => {
  const {
    lang,
    stats,
    profile,
    updateProfile,
    agreedTerms,
    setAgreedTerms,
    setHasEnteredChat,
    setVerifyModalOpen,
  } = useApp();
  const navigate = useNavigate();
  const t = getCopy(lang);

  const [selectedDept, setSelectedDept] = useState(profile.departmentCode || 'CSE');
  const [selectedMood, setSelectedMood] = useState<MoodKey>(profile.mood || 'tong_cha');
  const [search, setSearch] = useState('');
  const [needsConsentError, setNeedsConsentError] = useState(false);
  const [uniMailExpanded, setUniMailExpanded] = useState(false);
  const [scenarioIdx, setScenarioIdx] = useState(0);

  const scenario = HERO_SCENARIOS[scenarioIdx];
  const selectedDeptObj = getDepartmentByCode(selectedDept);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return SUST_DEPARTMENTS.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.schoolLabel.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [search]);

  const enterChat = async (forceAgree = false) => {
    if (!agreedTerms && !forceAgree) {
      setNeedsConsentError(true);
      return;
    }
    if (forceAgree) {
      setAgreedTerms(true);
    }
    setNeedsConsentError(false);
    await updateProfile({ departmentCode: selectedDept, mood: selectedMood });
    setHasEnteredChat(true);
    navigate('/chat');
  };

  return (
    <Layout>
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Hero Copy + Interactive Mascot Diagram */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-text)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.hero.badge}</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                {t.hero.titleLine1}{' '}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                  {t.hero.titleLine2}
                </span>
              </h1>
              <p className="text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>
            </div>

            {/* Interactive Owl-Lock-Panda Diagram */}
            <button
              type="button"
              onClick={() => setScenarioIdx((i) => (i + 1) % HERO_SCENARIOS.length)}
              className="surface-card w-full rounded-2xl p-5 text-left transition-all hover:border-[var(--border-strong)] cursor-pointer group"
              title="Click to cycle SUST campus pair preview"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted mb-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {stats.onlineCount} {t.hero.onlineSuffix}
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent-text)] font-bold">
                  {scenario.pill}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col items-center gap-1.5 flex-1">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-3xl group-hover:scale-105 transition-transform">
                    {scenario.left}
                  </div>
                  <span className="text-xs font-bold">{scenario.leftTag}</span>
                  <span className="text-[10px] text-muted">Masked Anon</span>
                </div>

                <div className="flex flex-col items-center gap-1.5 px-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-[2px] w-7 sm:w-12 bg-gradient-to-r from-transparent to-[var(--accent)]" />
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg shadow-purple-500/30 animate-pulse-soft">
                      <Lock className="h-4 w-4" />
                    </div>
                    <span className="h-[2px] w-7 sm:w-12 bg-gradient-to-l from-transparent to-[var(--accent)]" />
                  </div>
                  <span className="text-[10px] font-semibold text-muted">
                    {lang === 'bn' ? 'ট্যাপ করে দেখুন' : 'Tap to cycle pair'}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 flex-1">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-3xl group-hover:scale-105 transition-transform">
                    {scenario.right}
                  </div>
                  <span className="text-xs font-bold">{scenario.rightTag}</span>
                  <span className="text-[10px] text-muted">Masked Anon</span>
                </div>
              </div>
            </button>

            {/* Quick Trust Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {[
                { icon: Cpu, label: lang === 'bn' ? 'RAM-এ চ্যাট' : 'RAM-Only Chat' },
                { icon: Flame, label: lang === 'bn' ? 'অ্যান্টি-ডেটিং' : 'Anti-Dating' },
                { icon: EyeOff, label: lang === 'bn' ? 'জিরো স্নুপিং' : 'Zero-Snooping' },
                { icon: Users, label: lang === 'bn' ? '২৮ ডিপার্টমেন্ট' : '28 SUST Depts' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="surface-card-2 rounded-xl px-3 py-2.5 flex items-center gap-2 font-semibold text-secondary"
                >
                  <item.icon className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Instant Entry Card */}
          <div className="lg:col-span-6">
            <div className="surface-card rounded-3xl p-5 sm:p-7 shadow-2xl shadow-purple-950/20">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold">{t.hero.cardTitle}</h2>
                  <p className="text-xs text-muted mt-1">{t.hero.cardSubtitle}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  SUST Only
                </span>
              </div>

              {/* 12 Quick Select Popular SUST Dept Chips */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mb-4">
                {POPULAR_DEPARTMENTS.map((dept) => {
                  const active = selectedDept === dept.code;
                  return (
                    <button
                      key={dept.code}
                      type="button"
                      onClick={() => {
                        setSelectedDept(dept.code);
                        setSearch('');
                      }}
                      className={`rounded-xl py-2 px-1 text-xs font-extrabold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-white border-transparent shadow-md shadow-purple-500/30 scale-[1.02]'
                          : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {dept.code}
                    </button>
                  );
                })}
              </div>

              {/* Autocomplete Search for All 28 SUST Departments */}
              <div className="relative mb-4">
                <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl overflow-hidden max-h-56 overflow-y-auto">
                    {searchResults.map((dept) => (
                      <button
                        key={dept.code}
                        type="button"
                        onClick={() => {
                          setSelectedDept(dept.code);
                          setSearch('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[var(--accent-soft)] flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] last:border-b-0 cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-xs text-[var(--accent-text)] mr-2">
                            {dept.code}
                          </span>
                          <span className="text-xs text-[var(--text-primary)]">{dept.name}</span>
                        </div>
                        <span className="text-[10px] text-muted shrink-0">{dept.schoolLabel}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Department Summary Pill */}
              {selectedDeptObj && (
                <div className="mb-3.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0" />
                    <span className="truncate font-semibold">
                      <strong>{selectedDeptObj.code}</strong> · {selectedDeptObj.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/departments')}
                    className="text-[11px] font-bold text-[var(--accent-text)] hover:underline shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'সব ২৮টি' : 'All 28'}
                  </button>
                </div>
              )}

              {/* Campus Vibe / Mood Tag Picker */}
              <div className="mb-4 space-y-1.5">
                <div className="text-[11px] font-bold text-muted">
                  {lang === 'bn' ? 'আজকের ক্যাম্পাস মুড / ভাইব:' : 'Current Campus Vibe / Mood:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUST_MOODS.map((m) => {
                    const active = selectedMood === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setSelectedMood(m.key)}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-white border-transparent'
                            : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {m.emoji} {lang === 'bn' ? m.labelBn : m.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inline Consent Highlight Bar (if user clicked Start unchecked) */}
              {needsConsentError && !agreedTerms && (
                <div className="mb-3 rounded-xl bg-red-500/15 border border-red-500/45 p-3 text-xs space-y-2">
                  <p className="text-red-300 font-semibold">
                    {selectedDept} {t.hero.agreePrompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => void enterChat(true)}
                    className="w-full rounded-lg bg-red-500 hover:bg-red-600 text-white font-bold py-2 text-xs cursor-pointer transition-colors"
                  >
                    {t.hero.agreeAndStart} ({selectedDept})
                  </button>
                </div>
              )}

              {/* Mandatory Rules & Terms Checkbox */}
              <label
                className={`mb-4 flex items-start gap-2.5 rounded-xl p-3 text-xs border transition-colors cursor-pointer ${
                  needsConsentError && !agreedTerms
                    ? 'border-red-500/70 bg-red-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => {
                    setAgreedTerms(e.target.checked);
                    if (e.target.checked) setNeedsConsentError(false);
                  }}
                  className="mt-0.5 h-4 w-4 accent-purple-500 rounded cursor-pointer shrink-0"
                />
                <span className="text-secondary leading-relaxed">
                  {t.hero.agreePrefix}{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/terms');
                    }}
                    className="font-bold text-[var(--accent-text)] underline cursor-pointer"
                  >
                    {t.hero.agreeLink}
                  </button>{' '}
                  {t.hero.agreeSuffix}
                </span>
              </label>

              {/* Start Chat CTA */}
              <button
                type="button"
                onClick={() => void enterChat(false)}
                className="btn-accent w-full rounded-2xl py-3.5 px-5 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 cursor-pointer"
              >
                <span>
                  {t.hero.startBtn} ({selectedDept})
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* Expandable Optional SUST Mail Verification */}
              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setUniMailExpanded((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-secondary hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[var(--accent-text)]" />
                    {t.hero.uniMailToggle}
                  </span>
                  {uniMailExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {uniMailExpanded && (
                  <div className="mt-3 rounded-xl bg-[var(--bg-surface-2)] p-3.5 space-y-3 border border-[var(--border-subtle)]">
                    <p className="text-[11px] text-muted leading-relaxed">{t.hero.uniMailHint}</p>
                    {profile.verifiedSustMail ? (
                      <div className="flex items-center justify-between rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-300">
                        <span className="font-semibold">
                          Verified ({profile.emailDomain || 'student.sust.edu'})
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate('/buddies')}
                          className="font-bold underline cursor-pointer"
                        >
                          {t.chat.savedFriends}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVerifyModalOpen(true)}
                        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 px-4 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        <span>
                          {lang === 'bn'
                            ? 'অফিসিয়াল SUST মেইল দিয়ে লগইন (@student.sust.edu)'
                            : 'Login with Official SUST Mail (@student.sust.edu)'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Verified SUST Departments & Campus Spots Marquee */}
      <section className="my-8 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 py-3.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-3">
          {[...SUST_LANDMARKS_MARQUEE, ...SUST_LANDMARKS_MARQUEE].map((label, idx) => (
            <span
              key={`${label}-${idx}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-4 py-1.5 text-xs font-bold text-secondary whitespace-nowrap"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              {label}
            </span>
          ))}
        </div>
      </section>

      {/* Core Guarantees Grid */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              emoji: '⚡',
              title: lang === 'bn' ? 'র‍্যাম-অনলি চ্যাট (Zero Snooping)' : 'Ephemeral Room RAM',
              desc:
                lang === 'bn'
                  ? 'আনরিপোর্টেড চ্যাট শুধু সার্ভার RAM-এ থাকে। Next বা ট্যাব ক্লোজ করলেই চ্যাট মুছে যায়।'
                  : 'Unreported conversations live strictly in room RAM and are wiped immediately on Next or tab close.',
            },
            {
              emoji: '🛡️',
              title: lang === 'bn' ? 'প্রি-সেন্ড অ্যান্টি-ডেটিং শিল্ড' : 'Pre-Send Safety Shield',
              desc:
                lang === 'bn'
                  ? 'M/F, ASL ফ্লার্টিং স্প্যাম, গালি ও Stage 0 ফোন নম্বর বা লিংক পাঠানোর আগেই ব্লক হয়।'
                  : 'Blocks M/F, ASL flirting spam, Bangla/Banglish profanity, and Stage 0 phone numbers or links before delivery.',
            },
            {
              emoji: '🎭',
              title: lang === 'bn' ? 'স্টেজড আইডেন্টিটি রিভিল' : 'Staged Selective Reveal',
              desc:
                lang === 'bn'
                  ? 'ডিপার্টমেন্ট, ব্যাচ, হল বা ডাকনাম — কোনটা কখন শেয়ার করবেন তা ৭টি অপশন দিয়ে নিজেই নিয়ন্ত্রণ করুন।'
                  : 'Choose Mutual Swap or One-Way reveal across 7 profile fields (Department, Batch, Hall, Interests, Nickname).',
            },
            {
              emoji: '🎓',
              title: lang === 'bn' ? 'শুধুই সাস্টিয়ানদের জন্য' : 'Verified SUST Friends',
              desc:
                lang === 'bn'
                  ? 'অফিসিয়াল @student.sust.edu মেইল হ্যাশ করে ভেরিফাই করলে Saved Friends আনলক হয়।'
                  : 'Verify @student.sust.edu once (stored cryptographically hashed) to unlock Add Friend & Saved Friends.',
            },
          ].map((card) => (
            <div key={card.title} className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="text-2xl">{card.emoji}</div>
              <h3 className="text-sm font-extrabold">{card.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  );
};
