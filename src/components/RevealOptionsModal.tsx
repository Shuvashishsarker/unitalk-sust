import React, { useState } from 'react';
import {
  X,
  Eye,
  Sparkles,
  UserPlus,
  BellOff,
  Settings,
  Flag,
  Check,
  ShieldAlert,
} from 'lucide-react';
import type { RevealFieldKey, ThemeMode } from '@shared/types';
import {
  REVEAL_FIELD_META,
  SCHOOL_LABELS,
  getDepartmentByCode,
} from '@shared/sustData';
import { useApp } from '../context/AppContext';

interface RevealOptionsModalProps {
  open: boolean;
  onClose: () => void;
  popupsPaused: boolean;
  onTogglePausePopups: () => void;
  onSendReveal: (mode: 'mutual' | 'one_way', fields: RevealFieldKey[]) => void;
  onAddFriend: () => void;
  onReportBlock: (reason: string) => void;
  onOpenSettings: () => void;
}

const ALL_FIELDS: RevealFieldKey[] = [
  'schoolType',
  'department',
  'studyYear',
  'hall',
  'interests',
  'nickname',
  'socialHandle',
];

export const RevealOptionsModal: React.FC<RevealOptionsModalProps> = ({
  open,
  onClose,
  popupsPaused,
  onTogglePausePopups,
  onSendReveal,
  onAddFriend,
  onReportBlock,
  onOpenSettings,
}) => {
  const { lang, theme, setTheme, profile } = useApp();
  const [mode, setMode] = useState<'mutual' | 'one_way'>('mutual');
  const [selectedFields, setSelectedFields] = useState<RevealFieldKey[]>([
    'schoolType',
    'department',
    'studyYear',
  ]);
  const [confirmReport, setConfirmReport] = useState(false);
  const [reportReason, setReportReason] = useState('M/F or dating spam');

  if (!open) return null;

  const dept = getDepartmentByCode(profile.departmentCode);

  const previewValue = (key: RevealFieldKey): string => {
    switch (key) {
      case 'schoolType':
        return dept ? SCHOOL_LABELS[dept.school].en : 'SUST';
      case 'department':
        return dept ? `${dept.code} · ${dept.name}` : profile.departmentCode || 'SUST';
      case 'studyYear':
        return `${profile.studyYear} (${profile.batch})`;
      case 'hall':
        return profile.hall || 'Not set';
      case 'interests':
        return profile.interests.length > 0 ? profile.interests.slice(0, 3).join(', ') : 'Campus';
      case 'nickname':
        return profile.nickname || 'Not set';
      case 'socialHandle':
        return profile.socialHandle || 'Not set';
    }
  };

  const toggleField = (key: RevealFieldKey) => {
    setSelectedFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="surface-card w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">
                {lang === 'bn' ? 'আইডেন্টিটি রিভিল ও চ্যাট অপশনস' : 'Identity Reveal & Chat Options'}
              </h2>
              <p className="text-[11px] text-muted">
                {lang === 'bn'
                  ? 'আপনি যেটুকু সিলেক্ট করবেন শুধু সেটুকুই শেয়ার হবে'
                  : 'Granular control — only selected fields leave your screen'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Reveal Mode Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-surface-2)] p-1 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setMode('mutual')}
            className={`rounded-xl py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              mode === 'mutual'
                ? 'bg-[var(--accent)] text-white shadow'
                : 'text-secondary hover:text-[var(--text-primary)]'
            }`}
          >
            Mutual Swap
          </button>
          <button
            type="button"
            onClick={() => setMode('one_way')}
            className={`rounded-xl py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              mode === 'one_way'
                ? 'bg-[var(--accent)] text-white shadow'
                : 'text-secondary hover:text-[var(--text-primary)]'
            }`}
          >
            One-Way Voluntary
          </button>
        </div>

        {/* 7 Selective Checkboxes */}
        <div className="space-y-2">
          {ALL_FIELDS.map((field) => {
            const checked = selectedFields.includes(field);
            return (
              <button
                key={field}
                type="button"
                onClick={() => toggleField(field)}
                className={`w-full rounded-xl px-3.5 py-2.5 border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  checked
                    ? 'bg-[var(--accent-soft)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface-2)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold">
                    {lang === 'bn'
                      ? REVEAL_FIELD_META[field].labelBn
                      : REVEAL_FIELD_META[field].labelEn}
                  </div>
                  <div className="text-[11px] text-muted truncate">{previewValue(field)}</div>
                </div>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md border shrink-0 ${
                    checked
                      ? 'bg-[var(--accent)] border-transparent text-white'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Send Reveal Action */}
        <button
          type="button"
          disabled={selectedFields.length === 0}
          onClick={() => {
            onSendReveal(mode, selectedFields);
            onClose();
          }}
          className="btn-accent w-full rounded-xl py-3 text-xs font-extrabold cursor-pointer"
        >
          {mode === 'mutual'
            ? `Send Mutual Reveal Offer (${selectedFields.length} fields)`
            : `Share One-Way Now (${selectedFields.length} fields)`}
        </button>

        {/* Quick Actions Strip */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
          {/* Chat Theme Picker */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-secondary flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              Chat Theme
            </span>
            <div className="flex gap-1.5">
              {(['purple', 'light', 'dark'] as ThemeMode[]).map((tMode) => (
                <button
                  key={tMode}
                  type="button"
                  onClick={() => setTheme(tMode)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize border cursor-pointer ${
                    theme === tMode
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface-2)] text-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  {tMode}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons Grid */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onAddFriend();
                onClose();
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-2.5 px-3 text-xs font-bold text-secondary hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              <span>{profile.verifiedSustMail ? 'Add Friend' : 'Add Friend (Verify)'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePausePopups}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-2.5 px-3 text-xs font-bold text-secondary hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BellOff className="h-3.5 w-3.5 text-amber-400" />
              <span>{popupsPaused ? 'Resume Popups' : 'Pause Popups'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-2.5 px-3 text-xs font-bold text-secondary hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmReport((v) => !v)}
              className="rounded-xl border border-red-500/40 bg-red-500/12 py-2.5 px-3 text-xs font-bold text-red-300 hover:bg-red-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Report &amp; Block</span>
            </button>
          </div>

          {/* Report Confirmation Box */}
          {confirmReport && (
            <div className="rounded-2xl border border-red-500/45 bg-red-500/10 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-red-300">
                <ShieldAlert className="h-4 w-4" />
                <span>Report captures last 45 messages &amp; disconnects immediately</span>
              </div>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-red-500/35 px-3 py-2 text-xs outline-none"
              >
                <option value="M/F or dating spam">M/F or dating spam</option>
                <option value="Harassment or profanity">Harassment or profanity</option>
                <option value="Unsolicited phone/social contact spam">
                  Unsolicited phone/social contact spam
                </option>
                <option value="Impersonation / Non-SUST spam">Impersonation / Non-SUST spam</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  onReportBlock(reportReason);
                  setConfirmReport(false);
                  onClose();
                }}
                className="w-full rounded-xl bg-red-500 hover:bg-red-600 text-white py-2 text-xs font-extrabold cursor-pointer"
              >
                Confirm Report &amp; Block
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
