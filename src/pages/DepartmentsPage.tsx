import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building2, ArrowRight, ShieldCheck } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { SUST_DEPARTMENTS, SCHOOL_LABELS } from '@shared/sustData';
import type { SchoolKey } from '@shared/types';

export const DepartmentsPage: React.FC = () => {
  const { lang, updateProfile, setAgreedTerms, setHasEnteredChat } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState<'all' | SchoolKey>('all');

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: SUST_DEPARTMENTS.length };
    for (const d of SUST_DEPARTMENTS) {
      map[d.school] = (map[d.school] || 0) + 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUST_DEPARTMENTS.filter((d) => {
      if (schoolFilter !== 'all' && d.school !== schoolFilter) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.building.toLowerCase().includes(q) ||
        d.schoolLabel.toLowerCase().includes(q)
      );
    });
  }, [query, schoolFilter]);

  const joinWithDepartment = async (code: string) => {
    await updateProfile({ departmentCode: code });
    setAgreedTerms(true);
    setHasEnteredChat(true);
    navigate('/chat');
  };

  const tabs: Array<{ key: 'all' | SchoolKey; label: string }> = [
    { key: 'all', label: `All (${counts.all})` },
    { key: 'applied_sciences', label: `Applied Sciences (${counts.applied_sciences})` },
    { key: 'physical_sciences', label: `Physical Sciences (${counts.physical_sciences})` },
    { key: 'life_sciences', label: `Life Sciences (${counts.life_sciences})` },
    { key: 'social_sciences', label: `Social Sciences (${counts.social_sciences})` },
    { key: 'business', label: `Business (${counts.business})` },
  ];

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-1 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified SUST Registry · @student.sust.edu</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">
              {lang === 'bn'
                ? 'সাস্টের সব ২৮টি ডিপার্টমেন্ট'
                : 'All 28 Supported SUST Departments'}
            </h1>
            <p className="text-sm text-secondary max-w-2xl">
              {lang === 'bn'
                ? 'শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ৫টি স্কুলের সকল ২৮টি ডিপার্টমেন্ট। নিজের ডিপার্টমেন্ট বেছে নিয়ে সরাসরি অ্যানোনিমাস আড্ডায় যোগ দিন।'
                : 'Every academic department across all 5 Schools at Shahjalal University of Science & Technology (SUST), Sylhet. Pick your department to jump directly into campus chat.'}
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'ডিপার্টমেন্ট বা বিল্ডিং খুঁজুন (CSE, IICT...)'
                  : 'Search department or building (CSE, IICT...)'
              }
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        {/* School Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSchoolFilter(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                schoolFilter === tab.key
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Department Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((dept) => (
            <div
              key={dept.code}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-extrabold text-[var(--accent-text)]">
                    {dept.code}
                  </span>
                  <span className="text-[11px] font-semibold text-muted">
                    {SCHOOL_LABELS[dept.school][lang]}
                  </span>
                </div>
                <h3 className="text-base font-extrabold leading-snug">{dept.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-muted">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{dept.building}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="rounded-md bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-mono text-secondary">
                    @student.sust.edu
                  </span>
                  <span className="rounded-md bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-mono text-secondary">
                    @sust.edu
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void joinWithDepartment(dept.code)}
                className="btn-accent w-full rounded-xl py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>
                  {lang === 'bn' ? `${dept.code} হিসেবে চ্যাটে যোগ দিন` : `Join Chat (${dept.code})`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-muted">
            No matching SUST department found for "{query}".
          </div>
        )}
      </div>
    </Layout>
  );
};
