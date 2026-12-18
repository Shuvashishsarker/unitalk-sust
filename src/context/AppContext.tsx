import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { LangMode, ThemeMode, UserProfile } from '@shared/types';
import { DEFAULT_REVEAL_RULES } from '@shared/sustData';

interface AppStats {
  onlineCount: number;
  totalVisits: number;
}

interface AppContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  lang: LangMode;
  setLang: (lang: LangMode) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  agreedTerms: boolean;
  setAgreedTerms: (agreed: boolean) => void;
  hasEnteredChat: boolean;
  setHasEnteredChat: (entered: boolean) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>, persistRemote?: boolean) => Promise<void>;
  refreshAuthProfile: () => Promise<void>;
  logoutSession: () => Promise<void>;
  stats: AppStats;
  setStats: React.Dispatch<React.SetStateAction<AppStats>>;
  verifyModalOpen: boolean;
  setVerifyModalOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'unitalk_sust_state_v1';

const DEFAULT_PROFILE: UserProfile = {
  sessionId: '',
  departmentCode: 'CSE',
  studyYear: '2nd Year',
  batch: '2022-23',
  hall: 'Sylhet City / Mess',
  favSpot: 'Tong-er Cha Stall',
  mood: 'tong_cha',
  interests: ['Tech & Coding', 'Campus Memes'],
  nickname: '',
  socialHandle: '',
  autoRevealPrompt: true,
  revealRules: { ...DEFAULT_REVEAL_RULES },
  verifiedSustMail: false,
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as {
        theme?: ThemeMode;
        lang?: LangMode;
        soundEnabled?: boolean;
        agreedTerms?: boolean;
        hasEnteredChat?: boolean;
        profile?: Partial<UserProfile>;
      };
    }
  } catch {
    // Ignore storage failures
  }
  return {};
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = loadInitialState();

  const [theme, setThemeState] = useState<ThemeMode>(saved.theme ?? 'purple');
  const [lang, setLangState] = useState<LangMode>(saved.lang ?? 'bn');
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(saved.soundEnabled ?? true);
  const [agreedTerms, setAgreedTermsState] = useState<boolean>(saved.agreedTerms ?? false);
  const [hasEnteredChat, setHasEnteredChatState] = useState<boolean>(saved.hasEnteredChat ?? false);
  const [profile, setProfile] = useState<UserProfile>({
    ...DEFAULT_PROFILE,
    ...(saved.profile ?? {}),
    revealRules: {
      ...DEFAULT_REVEAL_RULES,
      ...(saved.profile?.revealRules ?? {}),
    },
  });
  const [stats, setStats] = useState<AppStats>({ onlineCount: 1, totalVisits: 1248 });
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Sync lang attribute
  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  // Persist local preferences & guest profile
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme,
          lang,
          soundEnabled,
          agreedTerms,
          hasEnteredChat,
          profile,
        })
      );
    } catch {
      // ignore
    }
  }, [theme, lang, soundEnabled, agreedTerms, hasEnteredChat, profile]);

  const refreshAuthProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProfile((prev) => ({
          ...prev,
          ...data.profile,
          verifiedSustMail: true,
          emailDomain: data.emailDomain,
          revealRules: {
            ...DEFAULT_REVEAL_RULES,
            ...(data.profile?.revealRules ?? {}),
          },
        }));
      } else {
        setProfile((prev) => ({
          ...prev,
          verifiedSustMail: false,
          emailDomain: undefined,
        }));
      }
    } catch {
      // offline or dev server restarting
    }
  }, []);

  // Initial telemetry + verified profile check
  useEffect(() => {
    const visitedFlag = sessionStorage.getItem('unitalk_sust_visited');
    const url = visitedFlag ? '/api/stats' : '/api/stats?visit=1';
    if (!visitedFlag) sessionStorage.setItem('unitalk_sust_visited', '1');

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setStats({
            onlineCount: Math.max(1, Number(d.onlineCount || 1)),
            totalVisits: Number(d.totalVisits || 1248),
          });
        }
      })
      .catch(() => {});

    void refreshAuthProfile();
  }, [refreshAuthProfile]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>, persistRemote = false) => {
      let nextProfile: UserProfile | null = null;
      setProfile((prev) => {
        nextProfile = {
          ...prev,
          ...patch,
          revealRules: {
            ...prev.revealRules,
            ...(patch.revealRules ?? {}),
          },
        };
        return nextProfile;
      });

      if (persistRemote && nextProfile && (nextProfile as UserProfile).verifiedSustMail) {
        const p = nextProfile as UserProfile;
        await fetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            departmentCode: p.departmentCode,
            studyYear: p.studyYear,
            batch: p.batch,
            hall: p.hall,
            favSpot: p.favSpot,
            mood: p.mood,
            interests: p.interests,
            nickname: p.nickname,
            socialHandle: p.socialHandle,
            autoRevealPrompt: p.autoRevealPrompt,
            revealRules: p.revealRules,
          }),
        }).catch(() => {});
      }
    },
    []
  );

  const logoutSession = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setHasEnteredChatState(false);
    setAgreedTermsState(false);
    setProfile({ ...DEFAULT_PROFILE });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme: setThemeState,
        lang,
        setLang: setLangState,
        soundEnabled,
        setSoundEnabled: setSoundEnabledState,
        agreedTerms,
        setAgreedTerms: setAgreedTermsState,
        hasEnteredChat,
        setHasEnteredChat: setHasEnteredChatState,
        profile,
        updateProfile,
        refreshAuthProfile,
        logoutSession,
        stats,
        setStats,
        verifyModalOpen,
        setVerifyModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
