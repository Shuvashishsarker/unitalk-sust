import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Cpu,
  FileWarning,
  Lock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { checkMessageSafety } from '@shared/safety';
import type { SafetyCheckResult } from '@shared/types';

const SAFETY_PRESETS = [
  { label: 'Clean Chat', text: 'kal term test, IICT lab assignment done? ☕' },
  { label: 'M/F Spam', text: 'm or f?' },
  { label: 'Phone (Stage 0)', text: 'amar number 01712345678' },
  { label: 'Link / Handle', text: 'https://t.me/somehandle' },
];

export const HowItWorksPage: React.FC = () => {
  const { lang } = useApp();
  const navigate = useNavigate();

  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [previewReveal, setPreviewReveal] = useState({
    school: true,
    dept: true,
    batch: false,
    hall: false,
    nickname: false,
  });

  const [testInput, setTestInput] = useState(SAFETY_PRESETS[0].text);
  const [testResult, setTestResult] = useState<SafetyCheckResult>(() =>
    checkMessageSafety(SAFETY_PRESETS[0].text)
  );
  const [checking, setChecking] = useState(false);

  const runSafetyCheck = async (value: string) => {
    setTestInput(value);
    const local = checkMessageSafety(value);
    setTestResult(local);
    setChecking(true);
    try {
      const res = await fetch('/api/safety/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value, allowContacts: false }),
      });
      if (res.ok) {
        const data = (await res.json()) as SafetyCheckResult;
        setTestResult(data);
      }
    } catch {
      // keep local check
    } finally {
      setChecking(false);
    }
  };

  const partnerSeesList = [
    previewReveal.school ? 'Applied Sciences & Tech' : null,
    previewReveal.dept ? 'CSE (SUST)' : null,
    previewReveal.batch ? 'Batch 2022-23' : null,
    previewReveal.hall ? 'Shah Paran Hall' : null,
    previewReveal.nickname ? 'Shuvo' : null,
  ].filter(Boolean);

  return (
    <Layout>
      <div className="mx-auto max-w-5xl px-4 py-10 space-y-12">
        {/* Header */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--border-strong)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? 'জিরো-স্নুপিং আর্কিটেকচার' : 'Zero-Snooping Architecture'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            {lang === 'bn' ? 'UniTalk SUST কীভাবে কাজ করে' : 'How UniTalk SUST Works'}
          </h1>
          <p className="text-sm text-secondary">
            {lang === 'bn'
              ? 'কোনো ডাটাবেস লগ নেই, কোনো ডেটিং স্প্যাম নেই। র‍্যাম-অনলি চ্যাট, প্রি-সেন্ড শিল্ড এবং হ্যাশড সাস্ট মেইল প্রাইভেসি।'
              : 'Built from day one for privacy-first SUST campus conversations: ephemeral RAM rooms, pre-send safety filtering, and hashed @student.sust.edu verification.'}
          </p>
        </div>

        {/* 4 Architecture Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Cpu,
              title: 'Ephemeral Room RAM',
              desc:
                lang === 'bn'
                  ? 'আনরিপোর্টেড চ্যাট কেবল সার্ভারের র‍্যামে থাকে; Next বা ডিসকানেক্ট করলেই চিরতরে মুছে যায়।'
                  : 'Unreported chats exist strictly in server RAM and wipe instantly on disconnect.',
            },
            {
              icon: FileWarning,
              title: '45-Msg Report Capture',
              desc:
                lang === 'bn'
                  ? 'রিপোর্ট করলেই কেবল শেষ ৪৫টি মেসেজ মডারেশন রিভিউয়ের জন্য ক্যাপচার হয়।'
                  : 'Only when a user hits Report & Block are the last 45 messages captured for review.',
            },
            {
              icon: Lock,
              title: 'Hashed SUST Mail',
              desc:
                lang === 'bn'
                  ? 'অফিসিয়াল @student.sust.edu মেইল SHA-256 হ্যাশ করে রাখা হয়; পার্টনার কখনোই দেখে না।'
                  : 'Official SUST Workspace emails are cryptographically hashed — never shown to partners.',
            },
            {
              icon: Shield,
              title: 'Anti-Dating Shield',
              desc:
                lang === 'bn'
                  ? 'M/F স্প্যাম, গালি ও Stage 0 কন্টাক্ট শেয়ারিং মেসেজ ডেলিভারির আগেই ব্লক হয়।'
                  : 'Pre-send engine blocks M/F creep spam, profanity, and Stage 0 phone numbers/links.',
            },
          ].map((card) => (
            <div key={card.title} className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="font-extrabold text-sm">{card.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        {/* Interactive 4-Step Live Preview */}
        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">
                {lang === 'bn' ? 'ইন্টারেক্টিভ ৪-ধাপের প্রিভিউ' : 'Interactive 4-Step Live Preview'}
              </h2>
              <p className="text-xs text-muted">
                {lang === 'bn'
                  ? 'প্রতিটি ধাপে ক্লিক করে অভিজ্ঞতাটি দেখে নিন'
                  : 'Click each step to preview the real SUST chat & reveal flow'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([1, 2, 3, 4] as const).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setActiveStep(step)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold border cursor-pointer transition-colors ${
                    activeStep === step
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  STEP 0{step}
                </button>
              ))}
            </div>
          </div>

          <div className="surface-card-2 rounded-2xl p-5 sm:p-6 min-h-[210px]">
            {activeStep === 1 && (
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-[var(--accent-text)] uppercase">
                  STEP 01 · 1-Click SUST Dept Entry
                </span>
                <h3 className="text-lg font-bold">
                  {lang === 'bn'
                    ? 'সাইনআপ ছাড়াই ডিপার্টমেন্ট বেছে চ্যাট শুরু'
                    : 'Zero-Friction Campus Entry'}
                </h3>
                <p className="text-xs text-secondary max-w-xl">
                  Pick from 12 popular SUST department chips (`CSE`, `SWE`, `EEE`, `BBA`, `ARC`...)
                  or search all 28 departments, agree to Anti-Dating rules, and match instantly behind
                  a random SUST mascot (`Rainy Owl`, `Tong Panda`).
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {['CSE', 'SWE', 'EEE', 'PHY', 'ECO', 'ARC'].map((code) => (
                    <span
                      key={code}
                      className="rounded-lg bg-[var(--accent-soft)] border border-[var(--border-subtle)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]"
                    >
                      {code} · SUST
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-4">
                <span className="text-xs font-extrabold text-[var(--accent-text)] uppercase">
                  STEP 02 · Mascot Chat &amp; Quote Reply
                </span>
                <div className="space-y-2.5 max-w-lg">
                  <div className="rounded-2xl rounded-tl-sm bg-[var(--bubble-partner)] text-[var(--bubble-partner-text)] px-4 py-2.5 text-xs">
                    <div className="text-[10px] font-bold opacity-70 mb-1">🐼 Tong Panda · Anon</div>
                    Ajke Kilometre Road-e brishti dekhecho? 8AM class skip korlam 😅
                  </div>
                  <div className="ml-auto max-w-md rounded-2xl rounded-tr-sm bg-[var(--bubble-me)] text-[var(--bubble-me-text)] px-4 py-2.5 text-xs">
                    <div className="mb-1.5 rounded-lg bg-black/20 border-l-2 border-white/60 px-2.5 py-1 text-[10px] opacity-90">
                      Replying to Tong Panda: "8AM class skip korlam 😅"
                    </div>
                    Same bhai! Ekhon Tong-e cha kheye IICT lab-e jabo ☕
                  </div>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="space-y-4">
                <span className="text-xs font-extrabold text-[var(--accent-text)] uppercase">
                  STEP 03 · Live Selective Identity Reveal
                </span>
                <p className="text-xs text-secondary">
                  Toggle fields below to test what your partner sees when you accept a Mutual Swap:
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['school', 'School / Faculty'],
                      ['dept', 'Department (CSE)'],
                      ['batch', 'Batch (2022-23)'],
                      ['hall', 'Shah Paran Hall'],
                      ['nickname', 'Nickname (Shuvo)'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setPreviewReveal((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                        previewReveal[key]
                          ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-muted'
                      }`}
                    >
                      {previewReveal[key] ? '✓ ' : '+ '}
                      {label}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 text-xs">
                  <span className="text-muted font-semibold">Partner sees: </span>
                  <span className="font-bold text-[var(--accent-text)]">
                    {partnerSeesList.length > 0
                      ? partnerSeesList.join(' · ')
                      : '100% Hidden (Mascot Only)'}
                  </span>
                </div>
              </div>
            )}

            {activeStep === 4 && (
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-[var(--accent-text)] uppercase">
                  STEP 04 · Verified SUST Saved Friends
                </span>
                <p className="text-xs text-secondary max-w-xl">
                  Had a great conversation with a fellow SUSTian? Verify your official{' '}
                  <code className="text-[var(--accent-text)]">@student.sust.edu</code> mail once to
                  unlock <strong>Add Friend</strong> and keep your verified campus buddies in{' '}
                  <code>/buddies</code> without exposing personal socials prematurely.
                </p>
                <div className="inline-flex items-center gap-3 rounded-2xl bg-[var(--bg-surface)] border border-emerald-500/35 px-4 py-3 text-xs">
                  <span className="text-2xl">🦊</span>
                  <div>
                    <div className="font-bold">Chetona Fox · SWE (3rd Year)</div>
                    <div className="text-[11px] text-emerald-400">● Verified SUST Buddy · Online</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Live Pre-Send Safety Shield Tester */}
        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-extrabold flex items-center gap-2">
              <Shield className="h-5 w-5 text-[var(--accent-text)]" />
              <span>
                {lang === 'bn' ? 'লাইভ প্রি-সেন্ড সেফটি শিল্ড টেস্টার' : 'Live Pre-Send Safety Shield Tester'}
              </span>
            </h2>
            <p className="text-xs text-muted mt-1">
              {lang === 'bn'
                ? 'মেসেজ পাঠানোর আগেই আমাদের ফিল্টার কীভাবে স্প্যাম, গালি ও Stage 0 নম্বর/লিংক আটকায় তা নিজেই টেস্ট করুন।'
                : 'Test our real client + server pre-send moderation engine with one-click presets or your own message.'}
            </p>
          </div>

          {/* 4 Preset Buttons */}
          <div className="flex flex-wrap gap-2">
            {SAFETY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => void runSafetyCheck(preset.text)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold border cursor-pointer transition-colors ${
                  testInput === preset.text
                    ? 'bg-[var(--accent)] text-white border-transparent'
                    : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={testInput}
              onChange={(e) => void runSafetyCheck(e.target.value)}
              placeholder="Type any message to test pre-send shield..."
              className="flex-1 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => void runSafetyCheck(testInput)}
              className="btn-accent rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              {checking ? 'Checking...' : 'Test Message'}
            </button>
          </div>

          {/* Result Banner */}
          <div
            className={`rounded-2xl p-4 border flex items-start gap-3 text-xs ${
              testResult.allowed
                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/12 border-red-500/40 text-red-300'
            }`}
          >
            {testResult.allowed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-extrabold text-sm">
                {testResult.allowed
                  ? 'Allowed — Safe for SUST Campus Adda'
                  : `Blocked (${testResult.reasonCode})`}
              </div>
              <p className="opacity-90">
                {testResult.allowed
                  ? lang === 'bn'
                    ? 'এই মেসেজটি নিরাপদ এবং তাৎক্ষণিকভাবে চ্যাট রুমে ডেলিভারি হবে।'
                    : 'This message passes all anti-dating, profanity, and Stage 0 contact checks.'
                  : lang === 'bn'
                  ? testResult.reasonBn
                  : testResult.reasonEn}
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-accent rounded-xl px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{lang === 'bn' ? 'এখনই আড্ডা শুরু করুন' : 'Jump into SUST Chat'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
};
