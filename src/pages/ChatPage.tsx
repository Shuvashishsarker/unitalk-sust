import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  SkipForward,
  Smile,
  Dices,
  Eye,
  UserPlus,
  Users,
  Settings,
  Volume2,
  VolumeX,
  Reply,
  X,
  ShieldAlert,
  Sparkles,
  Check,
  Bot,
  Sun,
  Moon,
  Lightbulb,
  Target,
  BarChart2,
  Unlock,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { RevealOptionsModal } from '../components/RevealOptionsModal';
import { useApp } from '../context/AppContext';
import { getCopy } from '@shared/i18n';
import {
  QUICK_EMOJIS,
  REACTION_EMOJIS,
  REVEAL_FIELD_META,
  SUST_DEPARTMENTS,
  SUST_MOODS,
  getMoodMeta,
} from '@shared/sustData';
import { checkMessageSafety } from '@shared/safety';
import { playTone } from '../utils/sound';
import type {
  CampusScope,
  ChatMessage,
  DeptGuessGameState,
  HintKind,
  MoodKey,
  PartialRevealedProfile,
  RevealFieldKey,
  RevealOffer,
  SustPollState,
  ThemeMode,
  TopicKey,
  TrustProgress,
  TrustStage,
} from '@shared/types';

type ChatStatus = 'connecting' | 'waiting' | 'connected' | 'ended' | 'banned';
type ComposerDrawer = 'none' | 'emoji' | 'hints' | 'game';

const TOPICS: Array<{ key: TopicKey; label: string }> = [
  { key: 'all', label: 'All Topics' },
  { key: 'exam_vent', label: 'Exam Vent' },
  { key: 'tech', label: 'Tech' },
  { key: 'deep_talk', label: 'Deep Talk' },
  { key: 'hobbies', label: 'Hobbies' },
];

const STAGE_META: Record<TrustStage, { label: string; color: string; desc: string }> = {
  0: { label: 'Stage 0 · 100% Anon', color: 'from-violet-500 to-indigo-500', desc: 'Chat to unlock Stage 1 reveal' },
  1: { label: 'Stage 1 · Warming Up', color: 'from-indigo-500 to-sky-400', desc: 'School, Year & Interests ready' },
  2: { label: 'Stage 2 · Campus Vibe', color: 'from-sky-400 to-emerald-400', desc: 'Dept, Batch, Hall & Nickname ready' },
  3: { label: 'Stage 3 · Full Trust', color: 'from-emerald-400 to-amber-400', desc: 'Social Handle & Verified Friend unlocked' },
};

const HINT_OPTIONS: Array<{ kind: HintKind; emoji: string; label: string }> = [
  { kind: 'school', emoji: '🎓', label: 'My School' },
  { kind: 'building', emoji: '🏢', label: 'My Building' },
  { kind: 'batch', emoji: '📅', label: 'My Batch' },
  { kind: 'year', emoji: '📚', label: 'Study Year' },
  { kind: 'fav_spot', emoji: '📍', label: 'Fav SUST Spot' },
];

export const ChatPage: React.FC = () => {
  const {
    lang,
    theme,
    setTheme,
    soundEnabled,
    setSoundEnabled,
    profile,
    updateProfile,
    stats,
    setStats,
    setVerifyModalOpen,
  } = useApp();
  const navigate = useNavigate();
  const t = getCopy(lang);

  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastEscTimeRef = useRef<number>(0);

  const [status, setStatus] = useState<ChatStatus>('connecting');
  const [scope, setScope] = useState<CampusScope>('all_sust');
  const [topic, setTopic] = useState<TopicKey>('all');
  const [waitSeconds, setWaitSeconds] = useState(0);

  const [myMascot, setMyMascot] = useState({ name: 'Rainy Owl', emoji: '🦉' });
  const [partnerMascot, setPartnerMascot] = useState({ name: 'Tong Panda', emoji: '🐼' });
  const [partnerMood, setPartnerMood] = useState<MoodKey>('tong_cha');
  const [commonGround, setCommonGround] = useState<string[]>([]);
  const [isDemoRoom, setIsDemoRoom] = useState(false);
  const [icebreaker, setIcebreaker] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [partnerTyping, setPartnerTyping] = useState(false);

  // Trust Ladder + Stage Milestone Prompts
  const [trust, setTrust] = useState<TrustProgress>({
    stage: 0,
    messageCount: 0,
    nextThreshold: 6,
    percent: 0,
  });
  const [stagePrompt, setStagePrompt] = useState<TrustStage | null>(null);

  // Interactive Cards: Guess My Dept + SUST This-or-That Poll
  const [deptGame, setDeptGame] = useState<DeptGuessGameState | null>(null);
  const [deptGuessInput, setDeptGuessInput] = useState('CSE');
  const [activePoll, setActivePoll] = useState<SustPollState | null>(null);

  // Composer & Modals
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [drawer, setDrawer] = useState<ComposerDrawer>('none');
  const [revealModalOpen, setRevealModalOpen] = useState(false);
  const [popupsPaused, setPopupsPaused] = useState(false);
  const [reactPickerMsgId, setReactPickerMsgId] = useState<string | null>(null);

  const [partnerRevealed, setPartnerRevealed] = useState<PartialRevealedProfile>({});
  const [myRevealedFields, setMyRevealedFields] = useState<RevealFieldKey[]>([]);
  const [incomingOffer, setIncomingOffer] = useState<RevealOffer | null>(null);

  const [toast, setToast] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(
    null
  );
  const [banReason, setBanReason] = useState('');

  const showToast = useCallback((kind: 'info' | 'error' | 'success', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  // Scroll to bottom when messages or interactive cards change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping, incomingOffer, deptGame, activePoll, stagePrompt]);

  // Wait timer while searching
  useEffect(() => {
    if (status !== 'waiting') {
      setWaitSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setWaitSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Double-Esc Quick Escape hotkey (instant Next + wipe chat)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (revealModalOpen) {
        setRevealModalOpen(false);
        return;
      }
      const now = Date.now();
      if (now - lastEscTimeRef.current <= 600) {
        lastEscTimeRef.current = 0;
        if (status === 'connected' || status === 'ended') {
          setDrawer('none');
          setReplyTo(null);
          setMessages([]);
          setDeptGame(null);
          setActivePoll(null);
          setStagePrompt(null);
          sendWs({ type: 'chat:next', scope, topic, profile });
          showToast('info', '⚡ Quick Escape (Esc × 2): Chat wiped & searching next SUSTian.');
        }
      } else {
        lastEscTimeRef.current = now;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealModalOpen, status, scope, topic, profile, sendWs, showToast]);

  // Connect WebSocket
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'queue:join',
          scope,
          topic,
          profile,
        })
      );
    };

    ws.onmessage = (event) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }

      switch (data.type) {
        case 'welcome': {
          if (data.mascot) setMyMascot(data.mascot as { name: string; emoji: string });
          setStats({
            onlineCount: Math.max(1, Number(data.onlineCount || 1)),
            totalVisits: Number(data.totalVisits || stats.totalVisits),
          });
          break;
        }
        case 'stats': {
          setStats({
            onlineCount: Math.max(1, Number(data.onlineCount || 1)),
            totalVisits: Number(data.totalVisits || stats.totalVisits),
          });
          break;
        }
        case 'queue:waiting': {
          setStatus('waiting');
          setMessages([]);
          setPartnerRevealed({});
          setMyRevealedFields([]);
          setIncomingOffer(null);
          setPartnerTyping(false);
          setIsDemoRoom(false);
          setCommonGround([]);
          setDeptGame(null);
          setActivePoll(null);
          setStagePrompt(null);
          setTrust({ stage: 0, messageCount: 0, nextThreshold: 6, percent: 0 });
          break;
        }
        case 'match:found': {
          setStatus('connected');
          const pm = data.partnerMascot as { name: string; emoji: string };
          setPartnerMascot(pm);
          setPartnerMood((data.partnerMood as MoodKey) || 'tong_cha');
          setCommonGround(Array.isArray(data.commonGround) ? (data.commonGround as string[]) : []);
          setIsDemoRoom(Boolean(data.isDemo));
          setIcebreaker(String(data.icebreaker || ''));
          setMessages([]);
          setPartnerRevealed({});
          setMyRevealedFields([]);
          setIncomingOffer(null);
          setPartnerTyping(false);
          setReplyTo(null);
          setDeptGame(null);
          setActivePoll(null);
          setStagePrompt(null);
          setTrust({ stage: 0, messageCount: 0, nextThreshold: 6, percent: 0 });
          playTone('match', soundEnabled);
          break;
        }
        case 'chat:message': {
          const m = data.message as ChatMessage;
          setMessages((prev) => [...prev, m]);
          if (m.sender === 'partner') {
            playTone('message', soundEnabled);
          }
          break;
        }
        case 'chat:reaction': {
          const messageId = String(data.messageId || '');
          const reactions = (data.reactions as ChatMessage['reactions']) || {};
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
          );
          break;
        }
        case 'trust:update': {
          const nextTrust = data.trust as TrustProgress;
          setTrust(nextTrust);
          const unlocked = data.newlyUnlocked as TrustStage | null;
          if (unlocked && unlocked > 0 && profile.autoRevealPrompt && !popupsPaused) {
            setStagePrompt(unlocked);
            playTone('reveal', soundEnabled);
          }
          break;
        }
        case 'game:dept_update': {
          const g = data.game as DeptGuessGameState;
          setDeptGame(g);
          if (g.status === 'won') {
            playTone('reveal', soundEnabled);
          }
          break;
        }
        case 'poll:update': {
          const p = data.poll as SustPollState;
          setActivePoll(p);
          if (p.resolved) {
            playTone('reveal', soundEnabled);
          }
          break;
        }
        case 'chat:typing': {
          setPartnerTyping(Boolean(data.isTyping));
          break;
        }
        case 'chat:icebreaker': {
          const prompt = String(data.prompt || '');
          setIcebreaker(prompt);
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              sender: 'system',
              text: `🎲 New SUST Icebreaker: ${prompt}`,
              timestamp: Date.now(),
            },
          ]);
          break;
        }
        case 'safety:blocked': {
          const safety = data.safety as { reasonEn?: string; reasonBn?: string };
          playTone('blocked', soundEnabled);
          showToast(
            'error',
            (lang === 'bn' ? safety.reasonBn : safety.reasonEn) || 'Blocked by Pre-Send Safety Shield.'
          );
          break;
        }
        case 'reveal:offer_sent': {
          showToast('info', 'Mutual Reveal Offer sent! Waiting for partner to accept.');
          break;
        }
        case 'reveal:offer_received': {
          const offer = data.offer as RevealOffer;
          setIncomingOffer(offer);
          playTone('reveal', soundEnabled);
          break;
        }
        case 'reveal:sent': {
          const fields = (data.fields as RevealFieldKey[]) || [];
          setMyRevealedFields((prev) => Array.from(new Set([...prev, ...fields])));
          showToast('success', 'Shared selected identity fields with your partner.');
          break;
        }
        case 'reveal:update': {
          const partnerData = (data.partnerData as PartialRevealedProfile) || {};
          setPartnerRevealed((prev) => ({ ...prev, ...partnerData }));
          playTone('reveal', soundEnabled);
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              sender: 'system',
              text: '🔓 New SUST profile info unlocked above!',
              timestamp: Date.now(),
            },
          ]);
          break;
        }
        case 'reveal:resolved': {
          setIncomingOffer(null);
          if (data.status === 'accepted') {
            const partnerData = (data.partnerData as PartialRevealedProfile) || {};
            const fields = (data.fields as RevealFieldKey[]) || [];
            setPartnerRevealed((prev) => ({ ...prev, ...partnerData }));
            setMyRevealedFields((prev) => Array.from(new Set([...prev, ...fields])));
            playTone('reveal', soundEnabled);
            setMessages((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                sender: 'system',
                text: '🤝 Mutual Reveal Swap accepted! Check revealed SUST details above.',
                timestamp: Date.now(),
              },
            ]);
          } else {
            showToast('info', 'Mutual Reveal offer was declined.');
          }
          break;
        }
        case 'buddy:auth_required': {
          showToast('info', 'Verify official @student.sust.edu mail to add Saved Friends.');
          setVerifyModalOpen(true);
          break;
        }
        case 'buddy:added': {
          playTone('reveal', soundEnabled);
          showToast('success', 'Added to Saved Friends (/buddies)!');
          break;
        }
        case 'buddy:partner_added_you': {
          showToast('info', `${String(data.mascotName || 'Partner')} added you to Saved Friends!`);
          break;
        }
        case 'report:confirmed': {
          const count = Number(data.capturedCount || 0);
          showToast(
            'info',
            `Reported & Blocked. Captured last ${count} messages for moderation review.`
          );
          setStatus('ended');
          break;
        }
        case 'chat:ended': {
          setStatus('ended');
          setPartnerTyping(false);
          setIncomingOffer(null);
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              sender: 'system',
              text:
                data.reason === 'reported'
                  ? 'Conversation ended & RAM room wiped.'
                  : 'Partner disconnected. Room RAM has been wiped.',
              timestamp: Date.now(),
            },
          ]);
          break;
        }
        case 'banned': {
          setStatus('banned');
          setBanReason(String(data.reason || 'Temporary moderation ban active.'));
          break;
        }
      }
    };

    ws.onclose = () => {
      setStatus((curr) => (curr === 'banned' ? 'banned' : 'ended'));
    };

    return () => {
      ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (nextScope: CampusScope, nextTopic: TopicKey) => {
    setScope(nextScope);
    setTopic(nextTopic);
    if (status === 'waiting') {
      sendWs({ type: 'queue:join', scope: nextScope, topic: nextTopic, profile });
    }
  };

  const handleMoodQuickChange = async (nextMood: MoodKey) => {
    await updateProfile({ mood: nextMood });
    sendWs({ type: 'profile:sync', profile: { ...profile, mood: nextMood } });
  };

  const handleNext = () => {
    setDrawer('none');
    setReplyTo(null);
    sendWs({ type: 'chat:next', scope, topic, profile });
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || status !== 'connected') return;

    const allowContacts = myRevealedFields.includes('socialHandle');
    const safety = checkMessageSafety(trimmed, { allowContacts });
    if (!safety.allowed) {
      playTone('blocked', soundEnabled);
      showToast(
        'error',
        (lang === 'bn' ? safety.reasonBn : safety.reasonEn) || 'Blocked by Safety Shield.'
      );
      return;
    }

    sendWs({
      type: 'chat:message',
      text: trimmed,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            senderLabel: replyTo.sender === 'me' ? myMascot.name : partnerMascot.name,
            text: replyTo.text,
          }
        : undefined,
    });

    setInput('');
    setReplyTo(null);
    setDrawer('none');
    sendWs({ type: 'chat:typing', isTyping: false });
  };

  const handleInputChange = (val: string) => {
    setInput(val);
    if (status !== 'connected') return;
    sendWs({ type: 'chat:typing', isTyping: val.trim().length > 0 });
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      sendWs({ type: 'chat:typing', isTyping: false });
    }, 1800);
  };

  const getStageFields = (stage: TrustStage): RevealFieldKey[] => {
    const entries = Object.entries(profile.revealRules) as Array<[RevealFieldKey, string]>;
    if (stage === 1) {
      const fromRules = entries.filter(([, r]) => r === 'stage1').map(([k]) => k);
      return fromRules.length > 0 ? fromRules : ['schoolType', 'studyYear', 'interests'];
    }
    if (stage === 2) {
      const fromRules = entries.filter(([, r]) => r === 'stage2').map(([k]) => k);
      return fromRules.length > 0 ? fromRules : ['department', 'hall', 'nickname'];
    }
    return ['department', 'nickname', 'socialHandle'];
  };

  const triggerStageReveal = (stage: TrustStage) => {
    const fields = getStageFields(stage);
    sendWs({ type: 'reveal:offer', mode: 'mutual', fields });
    setStagePrompt(null);
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['purple', 'light', 'dark'];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  const hasPartnerReveal = Object.keys(partnerRevealed).length > 0;
  const partnerMoodMeta = getMoodMeta(partnerMood);
  const stageMeta = STAGE_META[trust.stage];

  return (
    <Layout hideFooter>
      <div className="mx-auto max-w-5xl px-3 sm:px-4 py-3 sm:py-4 h-[calc(100vh-64px)] flex flex-col gap-2">
        {/* Top Matchmaking Controls & Partner Header */}
        <div className="surface-card rounded-2xl p-3 sm:px-4 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Partner Identity / Mood / Queue Status */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-xl shrink-0">
              {status === 'connected' ? partnerMascot.emoji : myMascot.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-sm truncate">
                  {status === 'connected'
                    ? partnerMascot.name
                    : status === 'waiting'
                    ? t.chat.finding
                    : status === 'banned'
                    ? 'Moderation Ban'
                    : 'Disconnected'}
                </span>
                {status === 'connected' && (
                  <>
                    <span className="rounded-md bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-muted">
                      {isDemoRoom ? 'Demo Sandbox' : 'Anon · SUST'}
                    </span>
                    <span className="rounded-md bg-[var(--accent-soft)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-text)]">
                      {partnerMoodMeta.emoji}{' '}
                      {lang === 'bn' ? partnerMoodMeta.labelBn : partnerMoodMeta.labelEn}
                    </span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-muted truncate">
                {status === 'connected'
                  ? hasPartnerReveal
                    ? 'Partial SUST identity revealed'
                    : t.chat.identityHidden
                  : `${stats.onlineCount} ${t.hero.onlineSuffix} · You: ${myMascot.emoji} ${myMascot.name} (${profile.departmentCode})`}
              </div>
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {status === 'connected' && (
              <>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'buddy:add' })}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2.5 py-1.5 text-xs font-bold text-secondary hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                  title="Add Friend"
                >
                  <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">{t.chat.addFriend}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRevealModalOpen(true)}
                  className="btn-accent rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{t.chat.revealOptions}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={cycleTheme}
              title="Switch Chat Theme"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-1.5 text-secondary hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'purple' ? (
                <Sparkles className="h-4 w-4 text-purple-400" />
              ) : theme === 'light' ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/buddies')}
              title={t.chat.savedFriends}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-1.5 text-secondary hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Users className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              title={t.chat.settings}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-1.5 text-secondary hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-Bar: Campus Scope + Topic Filters + Mood + Mute + Esc×2 */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={scope}
              onChange={(e) => handleFilterChange(e.target.value as CampusScope, topic)}
              aria-label="Campus scope"
              className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-bold outline-none focus:border-[var(--accent)]"
            >
              <option value="all_sust">All SUST · Fastest match</option>
              <option value="same_dept">Same Dept · {profile.departmentCode} first</option>
              <option value="other_dept">Other Dept · Cross-dept</option>
              <option value="same_batch">Same Batch · {profile.batch} first</option>
            </select>

            <select
              value={profile.mood || 'tong_cha'}
              onChange={(e) => void handleMoodQuickChange(e.target.value as MoodKey)}
              aria-label="My campus mood"
              className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-bold outline-none focus:border-[var(--accent)]"
            >
              {SUST_MOODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.emoji} {m.labelEn}
                </option>
              ))}
            </select>

            <div className="hidden md:flex items-center gap-1">
              {TOPICS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleFilterChange(scope, item.key)}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                    topic === item.key
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-surface)] text-secondary border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="hidden sm:inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-mono text-muted"
              title="Press Escape twice quickly to skip and wipe chat immediately"
            >
              Esc×2: Quick Next
            </span>
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-bold text-secondary flex items-center gap-1.5 cursor-pointer"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{t.chat.mute}</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-muted" />
                  <span>{t.chat.unmute}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progressive Trust Ladder Bar (visible while connected) */}
        {status === 'connected' && (
          <div className="surface-card rounded-xl px-3.5 py-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 font-bold">
                <Unlock className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                <span>{stageMeta.label}</span>
                <span className="text-muted font-normal hidden sm:inline">· {stageMeta.desc}</span>
              </div>
              <div className="flex items-center gap-2">
                {trust.nextThreshold !== null ? (
                  <span className="text-[10px] text-muted font-semibold">
                    {trust.messageCount}/{trust.nextThreshold} msgs to Stage {trust.stage + 1}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-emerald-400">Max Trust Reached</span>
                )}
                {trust.stage >= 1 && (
                  <button
                    type="button"
                    onClick={() => triggerStageReveal(trust.stage)}
                    className="rounded-lg bg-[var(--accent-soft)] border border-[var(--border-strong)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                  >
                    1-Tap Stage {trust.stage} Swap
                  </button>
                )}
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface-2)] overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${stageMeta.color} transition-all duration-500`}
                style={{ width: `${Math.max(6, trust.percent)}%` }}
              />
            </div>
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold border flex items-center justify-between gap-2 ${
              toast.kind === 'error'
                ? 'bg-red-500/15 border-red-500/45 text-red-300'
                : toast.kind === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                : 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-text)]'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.kind === 'error' && <ShieldAlert className="h-4 w-4 shrink-0" />}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Revealed Partner Info Chips */}
        {status === 'connected' && hasPartnerReveal && (
          <div className="surface-card-2 rounded-xl px-3.5 py-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-bold text-emerald-400">🔓 Partner Revealed:</span>
            {partnerRevealed.schoolType && (
              <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 font-semibold">
                {partnerRevealed.schoolType}
              </span>
            )}
            {partnerRevealed.department && (
              <span className="rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)] px-2 py-0.5 font-bold">
                {partnerRevealed.department}
              </span>
            )}
            {partnerRevealed.studyYear && (
              <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 font-semibold">
                {partnerRevealed.studyYear}
              </span>
            )}
            {partnerRevealed.hall && (
              <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 font-semibold">
                {partnerRevealed.hall}
              </span>
            )}
            {partnerRevealed.nickname && (
              <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 font-bold">
                @{partnerRevealed.nickname}
              </span>
            )}
            {partnerRevealed.socialHandle && (
              <span className="rounded-lg bg-emerald-500/15 text-emerald-300 px-2 py-0.5 font-bold">
                Social: {partnerRevealed.socialHandle}
              </span>
            )}
            {partnerRevealed.interests && partnerRevealed.interests.length > 0 && (
              <span className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 text-muted">
                {partnerRevealed.interests.join(', ')}
              </span>
            )}
          </div>
        )}

        {/* Main Chat Viewport */}
        <div className="surface-card flex-1 rounded-2xl overflow-hidden flex flex-col min-h-0">
          {status === 'banned' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <ShieldAlert className="h-12 w-12 text-red-400" />
              <h2 className="text-lg font-extrabold text-red-300">Access Temporarily Restricted</h2>
              <p className="text-xs text-muted max-w-md">{banReason}</p>
            </div>
          ) : status === 'waiting' || status === 'connecting' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--accent-soft)] border border-[var(--border-strong)] text-4xl animate-pulse-soft">
                {myMascot.emoji}
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold">{t.chat.finding}</h2>
                <p className="text-xs text-muted">
                  {stats.onlineCount} {t.hero.onlineSuffix} · Waiting {waitSeconds}s · Scope:{' '}
                  <strong className="text-[var(--accent-text)]">{scope.replace('_', ' ')}</strong>
                </p>
              </div>
              <p className="text-[11px] text-secondary max-w-sm">
                Tip: Open a second browser tab at <code>/chat</code> to test real-time 2-user
                WebSocket matching, or launch the solo SUSTian sandbox below!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'demo:start' })}
                  className="btn-accent rounded-xl px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Bot className="h-4 w-4" />
                  <span>
                    {lang === 'bn'
                      ? 'ডেমো সাস্টিয়ান দিয়ে টেস্ট করুন'
                      : 'Test with Demo SUSTian (Sandbox)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-4 py-2.5 text-xs font-bold text-secondary cursor-pointer"
                >
                  {lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}
                </button>
              </div>
            </div>
          ) : (
            /* Live Messages & Interactive Cards Viewport */
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* System Connected + Icebreaker + Secret Common Ground */}
              <div className="rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-4 py-3 text-xs text-center space-y-2">
                <div className="font-bold text-[var(--accent-text)]">
                  {partnerMascot.emoji} {t.chat.connectedWith} {partnerMascot.name}.{' '}
                  {t.chat.identityHidden}.
                </div>
                {icebreaker && (
                  <div className="text-secondary">
                    <span className="font-semibold">Prompt:</span> {icebreaker}
                  </div>
                )}
                {commonGround.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {commonGround.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300"
                      >
                        ✨ Secret Match: {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Messages */}
              {messages.map((m) => {
                if (m.sender === 'system') {
                  return (
                    <div
                      key={m.id}
                      className="mx-auto max-w-md rounded-xl bg-[var(--bg-surface-2)]/70 px-3 py-1.5 text-center text-[11px] text-muted"
                    >
                      {m.text}
                    </div>
                  );
                }

                const isMe = m.sender === 'me';
                const isHint = m.kind === 'hint';
                const reactionEntries = Object.entries(m.reactions ?? {}).filter(
                  ([, v]) => v.me || v.partner
                );

                return (
                  <div
                    key={m.id}
                    className={`group flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMe && (
                      <span className="text-lg shrink-0 select-none">{partnerMascot.emoji}</span>
                    )}

                    <div
                      className={`max-w-[80%] sm:max-w-[68%] flex flex-col ${
                        isMe ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                          isHint
                            ? 'bg-gradient-to-r from-amber-500/20 to-purple-500/20 border border-amber-400/40 text-[var(--text-primary)]'
                            : isMe
                            ? 'rounded-br-sm bg-[var(--bubble-me)] text-[var(--bubble-me-text)]'
                            : 'rounded-bl-sm bg-[var(--bubble-partner)] text-[var(--bubble-partner-text)]'
                        }`}
                      >
                        {isHint && (
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 mb-1 flex items-center gap-1">
                            <Lightbulb className="h-3 w-3" />
                            <span>{m.hintLabel || '1-Tap SUST Hint'}</span>
                          </div>
                        )}
                        {m.replyTo && (
                          <div className="mb-1.5 rounded-lg bg-black/20 border-l-2 border-white/60 px-2.5 py-1 text-[11px] opacity-90">
                            <div className="font-bold text-[10px]">{m.replyTo.senderLabel}</div>
                            <div className="truncate">{m.replyTo.text}</div>
                          </div>
                        )}
                        <div>{m.text}</div>
                      </div>

                      {/* Active Reaction Badges */}
                      {reactionEntries.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 px-1">
                          {reactionEntries.map(([emoji, info]) => {
                            const count = (info.me ? 1 : 0) + (info.partner ? 1 : 0);
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() =>
                                  sendWs({ type: 'chat:react', messageId: m.id, emoji })
                                }
                                className={`rounded-full px-2 py-0.5 text-[11px] border inline-flex items-center gap-1 cursor-pointer ${
                                  info.me
                                    ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-text)] font-bold'
                                    : 'bg-[var(--bg-surface-2)] border-[var(--border-subtle)] text-secondary'
                                }`}
                              >
                                <span>{emoji}</span>
                                {count > 1 && <span className="text-[10px]">{count}</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Meta & Quick Actions (Time, Reply, React) */}
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-muted px-1 relative">
                        <span>
                          {new Date(m.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyTo(m)}
                          className="opacity-70 hover:opacity-100 inline-flex items-center gap-0.5 cursor-pointer"
                          title="Quote reply"
                        >
                          <Reply className="h-3 w-3" />
                          <span>Reply</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReactPickerMsgId((curr) => (curr === m.id ? null : m.id))
                          }
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                          title="React"
                        >
                          😊 React
                        </button>

                        {reactPickerMsgId === m.id && (
                          <div className="flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2 py-1 shadow-lg">
                            {REACTION_EMOJIS.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  sendWs({ type: 'chat:react', messageId: m.id, emoji: em });
                                  setReactPickerMsgId(null);
                                }}
                                className="text-sm hover:scale-125 transition-transform cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Automatic Stage Milestone Reveal Card */}
              {stagePrompt && (
                <div className="mx-auto max-w-md rounded-2xl bg-gradient-to-br from-[var(--accent-soft)] to-emerald-500/10 border border-[var(--border-strong)] p-4 text-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-[var(--accent-text)]">
                      🎉 Stage {stagePrompt} Unlocked!
                    </span>
                    <button
                      type="button"
                      onClick={() => setStagePrompt(null)}
                      className="text-muted hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-secondary leading-relaxed">
                    {stagePrompt === 1
                      ? 'Great conversation momentum! Want to offer a Mutual Stage 1 Swap (School, Study Year, Interests)?'
                      : stagePrompt === 2
                      ? 'Strong SUST vibe! Unlock Stage 2 Mutual Swap to share Department, Hall, or Nickname.'
                      : 'Full Trust Stage reached! You can now mutually swap Social Handles or add each other as Verified SUST Friends.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => triggerStageReveal(stagePrompt)}
                      className="btn-accent rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                    >
                      Offer Stage {stagePrompt} Mutual Swap
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStagePrompt(null);
                        setRevealModalOpen(true);
                      }}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-secondary cursor-pointer"
                    >
                      Customize Fields
                    </button>
                  </div>
                </div>
              )}

              {/* Guess My Dept Mini-Game Card */}
              {deptGame && (
                <div className="mx-auto max-w-md rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-strong)] p-4 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-sm flex items-center gap-1.5 text-[var(--accent-text)]">
                      <Target className="h-4 w-4" />
                      <span>
                        {deptGame.owner === 'me'
                          ? `${partnerMascot.name} is guessing YOUR Dept!`
                          : `Guess ${partnerMascot.name}'s SUST Dept!`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeptGame(null)}
                      className="text-muted hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {deptGame.clues.map((clue) => (
                      <div
                        key={clue}
                        className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-1.5 font-semibold text-secondary"
                      >
                        🔍 {clue}
                      </div>
                    ))}
                  </div>

                  {deptGame.guesses.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-muted font-semibold">Guesses:</span>
                      {deptGame.guesses.map((g, i) => (
                        <span
                          key={`${g}-${i}`}
                          className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 font-mono font-bold"
                        >
                          {g}
                        </span>
                      ))}
                      <span className="text-muted">
                        ({deptGame.guesses.length}/{deptGame.maxAttempts})
                      </span>
                    </div>
                  )}

                  {deptGame.status === 'active' ? (
                    deptGame.owner === 'partner' ? (
                      <div className="flex gap-2">
                        <select
                          value={deptGuessInput}
                          onChange={(e) => setDeptGuessInput(e.target.value)}
                          className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-bold outline-none"
                        >
                          {SUST_DEPARTMENTS.map((d) => (
                            <option key={d.code} value={d.code}>
                              {d.code} — {d.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            sendWs({ type: 'game:dept_guess', deptCode: deptGuessInput })
                          }
                          className="btn-accent rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer"
                        >
                          Guess
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] text-muted italic">
                        Waiting for {partnerMascot.name} to make a guess...
                      </div>
                    )
                  ) : (
                    <div
                      className={`rounded-xl px-3 py-2 font-bold ${
                        deptGame.status === 'won'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                      }`}
                    >
                      {deptGame.status === 'won'
                        ? `🎯 Bullseye! Department unlocked: ${deptGame.revealedDept}`
                        : `😅 Out of tries! Answer revealed: ${deptGame.revealedDept}`}
                    </div>
                  )}
                </div>
              )}

              {/* SUST This-or-That Micro-Poll Card */}
              {activePoll && (
                <div className="mx-auto max-w-md rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-strong)] p-4 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-sm flex items-center gap-1.5 text-[var(--accent-text)]">
                      <BarChart2 className="h-4 w-4" />
                      <span>SUST This or That</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePoll(null)}
                      className="text-muted hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="font-bold text-sm">{activePoll.question}</div>

                  <div className="grid grid-cols-2 gap-2">
                    {(['A', 'B'] as const).map((choice) => {
                      const label = choice === 'A' ? activePoll.optionA : activePoll.optionB;
                      const pickedByMe = activePoll.myVote === choice;
                      const pickedByPartner = activePoll.resolved && activePoll.partnerVote === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={Boolean(activePoll.myVote) || activePoll.resolved}
                          onClick={() =>
                            sendWs({ type: 'poll:vote', pollId: activePoll.id, choice })
                          }
                          className={`rounded-xl p-3 border text-left space-y-1 transition-all cursor-pointer disabled:cursor-default ${
                            pickedByMe
                              ? 'bg-[var(--accent)] text-white border-transparent'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="font-bold text-xs">{label}</div>
                          {activePoll.resolved && (
                            <div className="text-[10px] opacity-90">
                              {pickedByMe && pickedByPartner
                                ? 'You & Partner'
                                : pickedByMe
                                ? 'You'
                                : pickedByPartner
                                ? partnerMascot.name
                                : '—'}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-[11px] font-semibold text-center">
                    {activePoll.resolved ? (
                      activePoll.myVote === activePoll.partnerVote ? (
                        <span className="text-emerald-400">
                          🔥 Exact SUST Vibe Match! You both picked the same!
                        </span>
                      ) : (
                        <span className="text-amber-300">
                          😄 Opposite Vibes! Debate time!
                        </span>
                      )
                    ) : activePoll.myVote ? (
                      <span className="text-muted">
                        Secret vote locked! Waiting for {partnerMascot.name}...
                      </span>
                    ) : activePoll.partnerVoted ? (
                      <span className="text-[var(--accent-text)]">
                        {partnerMascot.name} already voted! Pick yours to flip!
                      </span>
                    ) : (
                      <span className="text-muted">Vote secretly — reveals once both pick!</span>
                    )}
                  </div>
                </div>
              )}

              {/* Incoming Mutual Reveal Offer Card */}
              {incomingOffer && (
                <div className="mx-auto max-w-md rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-strong)] p-4 text-xs space-y-3">
                  <div className="font-extrabold text-sm">
                    🎭 {partnerMascot.name} sent a Mutual Reveal Offer
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {incomingOffer.fields.map((f) => (
                      <span
                        key={f}
                        className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-bold"
                      >
                        {REVEAL_FIELD_META[f].labelEn}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        sendWs({
                          type: 'reveal:respond',
                          offerId: incomingOffer.id,
                          accept: true,
                        })
                      }
                      className="btn-accent flex-1 rounded-xl py-2 font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Accept &amp; Swap</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sendWs({
                          type: 'reveal:respond',
                          offerId: incomingOffer.id,
                          accept: false,
                        })
                      }
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 font-bold text-secondary cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {/* Typing Indicator */}
              {partnerTyping && (
                <div className="flex items-center gap-2 text-xs text-muted px-2">
                  <span>{partnerMascot.emoji}</span>
                  <span className="italic">{partnerMascot.name} is typing...</span>
                </div>
              )}

              {/* Ended Reconnect CTA */}
              {status === 'ended' && (
                <div className="py-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-accent rounded-xl px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span>Find Next SUSTian</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendWs({ type: 'demo:start' })}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-4 py-2.5 text-xs font-bold text-secondary cursor-pointer"
                  >
                    Demo Sandbox
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Reply Preview Bar */}
          {replyTo && status === 'connected' && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-4 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-bold text-[var(--accent-text)]">
                  Replying to {replyTo.sender === 'me' ? myMascot.name : partnerMascot.name}:
                </span>{' '}
                <span className="text-muted truncate">{replyTo.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="text-muted hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Composer Drawers: Emoji / 1-Tap Hints / Guess Dept Launcher */}
          {drawer === 'emoji' && status === 'connected' && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2.5 flex flex-wrap gap-1.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setInput((prev) => `${prev}${em}`)}
                  className="rounded-lg p-1.5 text-lg hover:bg-[var(--bg-surface)] cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {drawer === 'hints' && status === 'connected' && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <Lightbulb className="h-3.5 w-3.5" />
                Drop a 1-Tap Hint:
              </span>
              {HINT_OPTIONS.map((h) => (
                <button
                  key={h.kind}
                  type="button"
                  onClick={() => {
                    sendWs({ type: 'chat:hint', hintKind: h.kind });
                    setDrawer('none');
                  }}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  {h.emoji} {h.label}
                </button>
              ))}
            </div>
          )}

          {drawer === 'game' && status === 'connected' && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[var(--accent-text)] flex items-center gap-1">
                <Target className="h-3.5 w-3.5" />
                Guess My Dept (3 Tries):
              </span>
              <button
                type="button"
                onClick={() => {
                  sendWs({ type: 'game:dept_start', mode: 'guess_mine' });
                  setDrawer('none');
                }}
                className="btn-accent rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                Let Partner Guess My Dept
              </button>
              {isDemoRoom && (
                <button
                  type="button"
                  onClick={() => {
                    sendWs({ type: 'game:dept_start', mode: 'guess_partner' });
                    setDrawer('none');
                  }}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  Guess Demo Partner's Dept
                </button>
              )}
            </div>
          )}

          {/* Composer Bar */}
          <form
            onSubmit={handleSendMessage}
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:p-3 flex items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={handleNext}
              disabled={status === 'banned'}
              title="Skip & Find Next SUSTian (or Esc × 2)"
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-2)] px-2.5 sm:px-3 py-2.5 text-xs font-extrabold text-secondary hover:text-[var(--text-primary)] inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <SkipForward className="h-4 w-4" />
              <span className="hidden sm:inline">{t.chat.nextBtn}</span>
            </button>

            <input
              type="text"
              value={input}
              disabled={status !== 'connected'}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={
                status === 'connected' ? t.chat.inputPlaceholder : 'Waiting for SUSTian match...'
              }
              className="flex-1 min-w-0 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)] disabled:opacity-50"
            />

            <button
              type="button"
              disabled={status !== 'connected'}
              onClick={() => setDrawer((d) => (d === 'hints' ? 'none' : 'hints'))}
              title="Drop 1-Tap Hint Card"
              className={`rounded-xl border p-2.5 disabled:opacity-40 cursor-pointer ${
                drawer === 'hints'
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-amber-300 hover:border-[var(--border-strong)]'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={status !== 'connected'}
              onClick={() => setDrawer((d) => (d === 'game' ? 'none' : 'game'))}
              title="Guess My Dept Mini-Game"
              className={`rounded-xl border p-2.5 disabled:opacity-40 cursor-pointer ${
                drawer === 'game'
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-secondary hover:text-[var(--text-primary)]'
              }`}
            >
              <Target className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={status !== 'connected'}
              onClick={() => {
                setDrawer('none');
                sendWs({ type: 'poll:create' });
              }}
              title="Drop SUST This-or-That Poll"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-secondary hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <BarChart2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={status !== 'connected'}
              onClick={() => setDrawer((d) => (d === 'emoji' ? 'none' : 'emoji'))}
              title="Insert Emoji"
              className={`rounded-xl border p-2.5 disabled:opacity-40 cursor-pointer ${
                drawer === 'emoji'
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-secondary hover:text-[var(--text-primary)]'
              }`}
            >
              <Smile className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={status !== 'connected'}
              onClick={() => sendWs({ type: 'chat:icebreaker' })}
              title="Roll Icebreaker Topic"
              className="hidden sm:inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-secondary hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <Dices className="h-4 w-4" />
            </button>

            <button
              type="submit"
              disabled={status !== 'connected' || input.trim().length === 0}
              className="btn-accent rounded-xl px-3.5 sm:px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">{t.chat.sendBtn}</span>
            </button>
          </form>
        </div>
      </div>

      <RevealOptionsModal
        open={revealModalOpen}
        onClose={() => setRevealModalOpen(false)}
        popupsPaused={popupsPaused}
        onTogglePausePopups={() => {
          setPopupsPaused((v) => !v);
          showToast('info', popupsPaused ? 'Auto-reveal popups resumed.' : 'Auto-reveal popups paused.');
        }}
        onSendReveal={(mode, fields) => sendWs({ type: 'reveal:offer', mode, fields })}
        onAddFriend={() => sendWs({ type: 'buddy:add' })}
        onReportBlock={(reason) => sendWs({ type: 'chat:report', reason })}
        onOpenSettings={() => navigate('/settings')}
      />
    </Layout>
  );
};
