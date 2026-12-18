import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Sparkles,
  ShieldCheck,
  Menu,
  X,
  Users,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCopy } from '@shared/i18n';
import type { ThemeMode } from '@shared/types';
import { SustMailVerifyModal } from './SustMailVerifyModal';

interface LayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ children, hideFooter = false }) => {
  const {
    theme,
    setTheme,
    lang,
    setLang,
    soundEnabled,
    setSoundEnabled,
    stats,
    profile,
    setVerifyModalOpen,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const t = getCopy(lang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/', label: t.nav.home },
    { path: '/how-it-works', label: t.nav.howItWorks },
    { path: '/departments', label: t.nav.departments },
    { path: '/about', label: t.nav.about },
    { path: '/terms', label: t.nav.terms },
  ];

  const cycleTheme = () => {
    const order: ThemeMode[] = ['purple', 'light', 'dark'];
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
  };

  const themeLabel = theme === 'purple' ? 'Purple' : theme === 'light' ? 'Light' : 'Dark';

  return (
    <div className="app-bg min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-lg shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform">
              🦉
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-base">UniTalk</span>
                <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-text)] border border-[var(--border-subtle)]">
                  SUST
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  {stats.onlineCount} {t.hero.onlineSuffix}
                </span>
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active =
                item.path === '/'
                  ? location.pathname === '/' || location.pathname === '/onboarding'
                  : location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-secondary hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Language Switch */}
            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              title="Switch Language (বাংলা / EN)"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-secondary hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {lang === 'bn' ? 'EN' : 'বাং'}
            </button>

            {/* Theme Switch */}
            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${themeLabel}`}
              className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-secondary hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {theme === 'purple' ? (
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
              ) : theme === 'light' ? (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-indigo-400" />
              )}
              <span className="hidden sm:inline">{themeLabel}</span>
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-secondary hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted" />
              )}
            </button>

            {/* SUST Mail Auth / Verified Badge */}
            {profile.verifiedSustMail ? (
              <button
                type="button"
                onClick={() => navigate('/buddies')}
                className="hidden sm:flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'ভেরিফায়েড' : 'Verified'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVerifyModalOpen(true)}
                className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-secondary hover:border-[var(--border-strong)] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                <span>{t.nav.login}</span>
              </button>
            )}

            {/* Quick Start Chat Button when not on /chat */}
            {location.pathname !== '/chat' && (
              <button
                type="button"
                onClick={() => navigate('/chat')}
                className="hidden md:flex items-center gap-1.5 btn-accent rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{t.nav.startChat}</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-secondary cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left rounded-lg px-3 py-2 text-sm font-semibold text-secondary hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (profile.verifiedSustMail) navigate('/buddies');
                  else setVerifyModalOpen(true);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] py-2 text-xs font-semibold text-secondary cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>{profile.verifiedSustMail ? t.chat.savedFriends : t.nav.login}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/chat');
                }}
                className="flex-1 btn-accent rounded-lg py-2 text-xs font-bold cursor-pointer"
              >
                {t.nav.startChat}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      {!hideFooter && (
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 mt-14">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <span>🦉</span>
                  <span>UniTalk SUST</span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-text)]">
                    18+ &amp; SUST Only
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted max-w-lg">{t.footer.madeFor}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                {navItems.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="text-secondary hover:text-[var(--accent-text)] font-medium cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigate('/buddies')}
                  className="text-secondary hover:text-[var(--accent-text)] font-medium cursor-pointer"
                >
                  {t.chat.savedFriends}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="text-secondary hover:text-[var(--accent-text)] font-medium cursor-pointer"
                >
                  {t.chat.settings}
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <strong className="text-[var(--text-primary)]">{stats.onlineCount}</strong>{' '}
                  {t.hero.onlineSuffix}
                </span>
                <span>
                  {t.footer.visitsLabel}:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {stats.totalVisits.toLocaleString()}
                  </strong>
                </span>
              </div>
              <div>
                Shahjalal University of Science &amp; Technology (SUST), Kumargaon, Sylhet · Zero-Snooping Ephemeral Chat
              </div>
            </div>
          </div>
        </footer>
      )}

      <SustMailVerifyModal />
    </div>
  );
};
