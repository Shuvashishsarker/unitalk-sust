import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowLeft,
  LogOut,
  Save,
  CheckCircle2,
  Volume2,
  VolumeX,
  Globe,
  Sparkles,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import {
  SUST_DEPARTMENTS,
  STUDY_YEARS,
  SUST_BATCHES,
  SUST_HALLS,
  SUST_FAV_SPOTS,
  SUST_MOODS,
  INTEREST_TAGS,
  REVEAL_FIELD_META,
} from '@shared/sustData';
import type { MoodKey, RevealFieldKey, RevealStage, ThemeMode } from '@shared/types';

const REVEAL_FIELDS: RevealFieldKey[] = [
  'schoolType',
  'department',
  'studyYear',
  'hall',
  'interests',
  'nickname',
  'socialHandle',
];

const STAGES: Array<{ key: RevealStage; label: string }> = [
  { key: 'hidden', label: 'Hidden' },
  { key: 'stage1', label: 'Stage 1 (~5m)' },
  { key: 'stage2', label: 'Stage 2 (~12m)' },
  { key: 'manual', label: 'Manual' },
];

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    lang,
    setLang,
    soundEnabled,
    setSoundEnabled,
    profile,
    updateProfile,
    logoutSession,
    setVerifyModalOpen,
  } = useApp();
  const navigate = useNavigate();

  const [draft, setDraft] = useState(profile);
  const [savedToast, setSavedToast] = useState(false);

  const toggleInterest = (tag: string) => {
    setDraft((prev) => {
      if (prev.interests.includes(tag)) {
        return { ...prev, interests: prev.interests.filter((t) => t !== tag) };
      }
      if (prev.interests.length >= 5) return prev;
      return { ...prev, interests: [...prev.interests, tag] };
    });
  };

  const setFieldStage = (field: RevealFieldKey, stage: RevealStage) => {
    setDraft((prev) => ({
      ...prev,
      revealRules: {
        ...prev.revealRules,
        [field]: stage,
      },
    }));
  };

  const handleSave = async () => {
    await updateProfile(draft, true);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 3000);
  };

  const handleLogout = async () => {
    await logoutSession();
    navigate('/');
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {lang === 'bn' ? 'প্রোফাইল ও প্রাইভেসি সেটিংস' : 'Profile & Privacy Settings'}
            </h1>
            <p className="text-xs text-muted mt-1">
              SUST Campus Badge: <strong className="text-[var(--accent-text)]">{draft.departmentCode} · SUST</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-secondary hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Chat</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-300 hover:bg-red-500/20 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Switch / Logout</span>
            </button>
          </div>
        </div>

        {/* SUST Mail Verification Banner */}
        <div className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-[var(--border-strong)]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm">
                {profile.verifiedSustMail
                  ? `Official SUST Mail Verified (${profile.emailDomain || 'student.sust.edu'})`
                  : 'Verify Official SUST Mail (@student.sust.edu)'}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {profile.verifiedSustMail
                  ? 'Your profile settings and Saved Friends sync safely via cryptographic email hash.'
                  : 'Optional — unlock Add Friend, Saved Friends (/buddies), and profile persistence. Personal @gmail.com is blocked.'}
              </p>
            </div>
          </div>
          {!profile.verifiedSustMail && (
            <button
              type="button"
              onClick={() => setVerifyModalOpen(true)}
              className="btn-accent rounded-xl px-4 py-2 text-xs font-bold shrink-0 cursor-pointer"
            >
              Verify SUST Mail
            </button>
          )}
        </div>

        {/* Global Preferences */}
        <section className="surface-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-extrabold">Global Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="surface-card-2 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                <span>Theme</span>
              </div>
              <div className="flex gap-1.5">
                {(['purple', 'light', 'dark'] as ThemeMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTheme(m)}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold capitalize border cursor-pointer ${
                      theme === m
                        ? 'bg-[var(--accent)] text-white border-transparent'
                        : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card-2 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                <span>Language</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold border cursor-pointer ${
                    lang === 'bn'
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold border cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="surface-card-2 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold flex items-center gap-1.5">
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-muted" />
                )}
                <span>Sound Effects</span>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-full rounded-lg py-1.5 text-[11px] font-bold border cursor-pointer ${
                  soundEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-muted'
                }`}
              >
                {soundEnabled ? 'Sound On' : 'Muted'}
              </button>
            </div>
          </div>
        </section>

        {/* Optional SUST Profile Details */}
        <section className="surface-card rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-extrabold">Optional SUST Profile Details</h2>
            <p className="text-xs text-muted">
              Nothing here is ever shown automatically at Stage 0 — only when you reveal it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-secondary mb-1.5">Department (28 SUST Depts)</label>
              <select
                value={draft.departmentCode}
                onChange={(e) => setDraft((p) => ({ ...p, departmentCode: e.target.value }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {SUST_DEPARTMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Study Year</label>
              <select
                value={draft.studyYear}
                onChange={(e) => setDraft((p) => ({ ...p, studyYear: e.target.value }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {STUDY_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">SUST Batch / Session</label>
              <select
                value={draft.batch}
                onChange={(e) => setDraft((p) => ({ ...p, batch: e.target.value }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {SUST_BATCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Hall / Residence</label>
              <select
                value={draft.hall}
                onChange={(e) => setDraft((p) => ({ ...p, hall: e.target.value }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {SUST_HALLS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Nickname (Optional)</label>
              <input
                type="text"
                value={draft.nickname}
                onChange={(e) => setDraft((p) => ({ ...p, nickname: e.target.value }))}
                placeholder="e.g. Shuvo"
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Social Handle (Optional)</label>
              <input
                type="text"
                value={draft.socialHandle}
                onChange={(e) => setDraft((p) => ({ ...p, socialHandle: e.target.value }))}
                placeholder="e.g. @ig_handle or fb.com/..."
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Favorite SUST Spot (for 1-Tap Hints)</label>
              <select
                value={draft.favSpot || 'Tong-er Cha Stall'}
                onChange={(e) => setDraft((p) => ({ ...p, favSpot: e.target.value }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {SUST_FAV_SPOTS.map((spot) => (
                  <option key={spot} value={spot}>
                    {spot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1.5">Current Campus Mood / Vibe</label>
              <select
                value={draft.mood || 'tong_cha'}
                onChange={(e) => setDraft((p) => ({ ...p, mood: e.target.value as MoodKey }))}
                className="w-full rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs outline-none focus:border-[var(--accent)]"
              >
                {SUST_MOODS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.emoji} {m.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Interests (max 5 from 8 preset tags) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-secondary">Interests (max 5)</span>
              <span className="text-muted">{draft.interests.length}/5 selected</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {INTEREST_TAGS.map((tag) => {
                const selected = draft.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent)] text-white border-transparent'
                        : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Per-Field Staged Reveal Granularity */}
        <section className="surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold">Staged Identity Reveal Rules</h2>
              <p className="text-xs text-muted">
                Configure when each of the 7 fields becomes eligible to share during a chat.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.autoRevealPrompt}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, autoRevealPrompt: e.target.checked }))
                }
                className="h-4 w-4 accent-purple-500 rounded cursor-pointer"
              />
              <span>5–10 min Gentle Auto-Reveal Prompt</span>
            </label>
          </div>

          <div className="space-y-2.5">
            {REVEAL_FIELDS.map((field) => (
              <div
                key={field}
                className="surface-card-2 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <span className="text-xs font-bold">
                  {lang === 'bn'
                    ? REVEAL_FIELD_META[field].labelBn
                    : REVEAL_FIELD_META[field].labelEn}
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {STAGES.map((st) => {
                    const active = draft.revealRules[field] === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setFieldStage(field, st.key)}
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-bold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent)] text-white border-transparent'
                            : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex items-center justify-between gap-3">
          {savedToast ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Settings saved!
            </span>
          ) : (
            <span className="text-xs text-muted">
              Changes apply immediately to your next SUST match &amp; reveal offers.
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleSave()}
            className="btn-accent rounded-xl px-6 py-3 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>
    </Layout>
  );
};
