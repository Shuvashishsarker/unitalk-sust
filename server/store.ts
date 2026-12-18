import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { SavedBuddy, UserProfile } from '../shared/types';
import { DEFAULT_REVEAL_RULES } from '../shared/sustData';

export interface ModerationReport {
  id: string;
  reportedSessionKey: string;
  reporterKey: string;
  reporterWeight: number;
  reason: string;
  capturedMessages: Array<{ sender: string; text: string; timestamp: number }>;
  createdAt: number;
}

export interface BanRecord {
  key: string;
  strikes: number;
  bannedUntil: number | 'permanent';
  reason: string;
  updatedAt: number;
}

export interface PersistedUser {
  emailHash: string;
  emailDomain: string;
  profile: Omit<UserProfile, 'sessionId' | 'verifiedSustMail' | 'emailDomain'>;
  buddies: SavedBuddy[];
  createdAt: number;
  updatedAt: number;
}

interface StoreData {
  totalVisits: number;
  users: Record<string, PersistedUser>;
  reports: ModerationReport[];
  bans: Record<string, BanRecord>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const HASH_SALT = process.env.EMAIL_HASH_SALT || 'unitalk-sust-zero-snooping-salt-v1';

export function hashIdentifier(raw: string): string {
  return crypto
    .createHmac('sha256', HASH_SALT)
    .update(raw.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
}

class AppStore {
  private data: StoreData;

  constructor() {
    this.data = this.load();
  }

  private load(): StoreData {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        return {
          totalVisits: typeof parsed.totalVisits === 'number' ? parsed.totalVisits : 1248,
          users: parsed.users ?? {},
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
          bans: parsed.bans ?? {},
        };
      }
    } catch {
      // Fallback to fresh store
    }
    return {
      totalVisits: 1248,
      users: {},
      reports: [],
      bans: {},
    };
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[store] Failed to persist store.json:', err);
    }
  }

  getTotalVisits(): number {
    return this.data.totalVisits;
  }

  incrementVisits(): number {
    this.data.totalVisits += 1;
    this.save();
    return this.data.totalVisits;
  }

  getOrCreateVerifiedUser(email: string, emailDomain: string, defaultDept = 'CSE'): PersistedUser {
    const emailHash = hashIdentifier(email);
    const existing = this.data.users[emailHash];
    if (existing) {
      return existing;
    }
    const now = Date.now();
    const fresh: PersistedUser = {
      emailHash,
      emailDomain,
      profile: {
        departmentCode: defaultDept,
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
      },
      buddies: [],
      createdAt: now,
      updatedAt: now,
    };
    this.data.users[emailHash] = fresh;
    this.save();
    return fresh;
  }

  getVerifiedUser(emailHash: string): PersistedUser | undefined {
    return this.data.users[emailHash];
  }

  updateVerifiedProfile(
    emailHash: string,
    patch: Partial<PersistedUser['profile']>
  ): PersistedUser | undefined {
    const user = this.data.users[emailHash];
    if (!user) return undefined;
    user.profile = {
      ...user.profile,
      ...patch,
      revealRules: {
        ...user.profile.revealRules,
        ...(patch.revealRules ?? {}),
      },
    };
    user.updatedAt = Date.now();
    this.save();
    return user;
  }

  addBuddy(emailHash: string, buddy: Omit<SavedBuddy, 'id' | 'addedAt'>): SavedBuddy | undefined {
    const user = this.data.users[emailHash];
    if (!user) return undefined;
    const existing = user.buddies.find((b) => b.partnerHash === buddy.partnerHash);
    if (existing) return existing;
    const created: SavedBuddy = {
      ...buddy,
      id: crypto.randomUUID(),
      addedAt: Date.now(),
    };
    user.buddies.unshift(created);
    user.updatedAt = Date.now();
    this.save();
    return created;
  }

  removeBuddy(emailHash: string, buddyId: string): boolean {
    const user = this.data.users[emailHash];
    if (!user) return false;
    const before = user.buddies.length;
    user.buddies = user.buddies.filter((b) => b.id !== buddyId);
    if (user.buddies.length !== before) {
      user.updatedAt = Date.now();
      this.save();
      return true;
    }
    return false;
  }

  isBanned(sessionKey: string): BanRecord | null {
    const record = this.data.bans[sessionKey];
    if (!record) return null;
    if (record.bannedUntil === 'permanent') return record;
    if (Date.now() < record.bannedUntil) return record;
    return null;
  }

  recordReport(params: {
    reportedSessionKey: string;
    reporterKey: string;
    reporterVerified: boolean;
    reason: string;
    messages: Array<{ sender: string; text: string; timestamp: number }>;
  }): { banTriggered: boolean; banRecord?: BanRecord } {
    // Capture strictly the last 45 messages only
    const capturedMessages = params.messages.slice(-45);
    const report: ModerationReport = {
      id: crypto.randomUUID(),
      reportedSessionKey: params.reportedSessionKey,
      reporterKey: params.reporterKey,
      reporterWeight: params.reporterVerified ? 1.5 : 1.0,
      reason: params.reason || 'User reported misconduct',
      capturedMessages,
      createdAt: Date.now(),
    };
    this.data.reports.push(report);

    // Keep last 500 moderation reports max
    if (this.data.reports.length > 500) {
      this.data.reports = this.data.reports.slice(-500);
    }

    // Weighted report check: 5 distinct weighted reports within 24 hours -> 30-day ban; 2nd strike -> permanent
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const recentForTarget = this.data.reports.filter(
      (r) => r.reportedSessionKey === params.reportedSessionKey && r.createdAt >= cutoff
    );

    const distinctReporterWeights = new Map<string, number>();
    for (const r of recentForTarget) {
      const prev = distinctReporterWeights.get(r.reporterKey) ?? 0;
      distinctReporterWeights.set(r.reporterKey, Math.max(prev, r.reporterWeight));
    }

    let totalWeight = 0;
    for (const w of distinctReporterWeights.values()) {
      totalWeight += w;
    }

    let banTriggered = false;
    let banRecord: BanRecord | undefined;

    if (totalWeight >= 5) {
      const existing = this.data.bans[params.reportedSessionKey];
      const nextStrikes = (existing?.strikes ?? 0) + 1;
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      banRecord = {
        key: params.reportedSessionKey,
        strikes: nextStrikes,
        bannedUntil: nextStrikes >= 2 ? 'permanent' : Date.now() + thirtyDaysMs,
        reason:
          nextStrikes >= 2
            ? 'Permanent ban: 2nd moderation strike (5+ weighted reports).'
            : '30-day automatic ban: 5+ distinct weighted reports in 24h.',
        updatedAt: Date.now(),
      };
      this.data.bans[params.reportedSessionKey] = banRecord;
      banTriggered = true;
    }

    this.save();
    return { banTriggered, banRecord };
  }
}

export const store = new AppStore();
