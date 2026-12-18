import crypto from 'crypto';
import type { WebSocket } from 'ws';
import type {
  CampusScope,
  HintKind,
  MoodKey,
  PartialRevealedProfile,
  RevealFieldKey,
  TopicKey,
  TrustStage,
  UserProfile,
} from '../shared/types';
import {
  computeTrustStage,
  getDepartmentByCode,
  pickRandomIcebreaker,
  pickRandomMascot,
  pickRandomPoll,
  REACTION_EMOJIS,
  SCHOOL_LABELS,
} from '../shared/sustData';
import { checkMessageSafety } from '../shared/safety';
import { hashIdentifier, store } from './store';

interface EphemeralMessage {
  id: string;
  senderSessionId: string;
  text: string;
  timestamp: number;
  kind?: 'text' | 'hint';
  hintLabel?: string;
  reactions: Record<string, Set<string>>; // emoji -> Set<sessionId>
  replyTo?: {
    id: string;
    senderLabel: string;
    text: string;
  };
}

interface RoomDeptGame {
  id: string;
  ownerSessionId: string; // whose dept is being guessed
  guesserSessionId: string;
  secretDeptCode: string;
  secretDeptFull: string;
  allClues: [string, string, string];
  unlockedClueCount: number;
  guesses: string[];
  maxAttempts: number;
  status: 'active' | 'won' | 'failed';
}

interface RoomPoll {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  votes: Record<string, 'A' | 'B'>;
  resolved: boolean;
}

interface ActiveRoom {
  id: string;
  participants: [string, string]; // sessionIds (second may be 'DEMO_BOT' in solo sandbox)
  isDemo: boolean;
  demoMascot?: { name: string; emoji: string };
  demoMood?: MoodKey;
  demoProfile?: PartialRevealedProfile;
  demoDeptCode?: string;
  demoInterests?: string[];
  demoBatch?: string;
  demoHall?: string;
  messages: EphemeralMessage[]; // Strictly in RAM — wiped on disconnect
  createdAt: number;
  icebreaker: string;
  highestStageNotified: TrustStage;
  revealedBy: Record<string, Set<RevealFieldKey>>;
  pendingOffers: Map<
    string,
    {
      id: string;
      fromSessionId: string;
      mode: 'mutual' | 'one_way';
      fields: RevealFieldKey[];
    }
  >;
  activeGame: RoomDeptGame | null;
  activePoll: RoomPoll | null;
  lastPollQuestion?: string;
}

interface ClientConnection {
  ws: WebSocket;
  sessionId: string;
  ipKey: string;
  emailHash?: string;
  mascot: { name: string; emoji: string };
  profile: UserProfile;
  scope: CampusScope;
  topic: TopicKey;
  inQueue: boolean;
  queuedAt: number;
  roomId: string | null;
  blockedPeers: Set<string>;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function extractRevealedFields(
  profile: UserProfile,
  fields: RevealFieldKey[]
): PartialRevealedProfile {
  const dept = getDepartmentByCode(profile.departmentCode);
  const out: PartialRevealedProfile = {};
  for (const field of fields) {
    switch (field) {
      case 'schoolType':
        out.schoolType = dept ? SCHOOL_LABELS[dept.school].en : 'SUST Campus';
        break;
      case 'department':
        out.department = dept ? `${dept.code} — ${dept.name}` : profile.departmentCode || 'SUST';
        break;
      case 'studyYear':
        out.studyYear = profile.batch
          ? `${profile.studyYear || 'Undergrad'} (Batch ${profile.batch})`
          : profile.studyYear || 'Not set';
        break;
      case 'hall':
        out.hall = profile.hall || 'Not set';
        break;
      case 'interests':
        out.interests = profile.interests.length > 0 ? profile.interests : ['Campus Adda'];
        break;
      case 'nickname':
        out.nickname = profile.nickname || 'Not set';
        break;
      case 'socialHandle':
        out.socialHandle = profile.socialHandle || 'Not set';
        break;
    }
  }
  return out;
}

function computeCommonGround(
  a: {
    departmentCode: string;
    batch: string;
    hall: string;
    interests: string[];
    mood?: MoodKey;
  },
  b: {
    departmentCode: string;
    batch: string;
    hall: string;
    interests: string[];
    mood?: MoodKey;
  }
): string[] {
  const items: string[] = [];
  const deptA = getDepartmentByCode(a.departmentCode);
  const deptB = getDepartmentByCode(b.departmentCode);

  if (deptA && deptB && deptA.school === deptB.school) {
    items.push('Same SUST School');
  }
  if (a.batch && b.batch && a.batch === b.batch) {
    items.push('Same SUST Batch');
  }
  if (a.hall && b.hall && a.hall === b.hall) {
    items.push('Same Hall / Residence');
  }
  const sharedInterests = a.interests.filter((tag) => b.interests.includes(tag));
  if (sharedInterests.length > 0) {
    items.push(
      `${sharedInterests.length} Shared Interest${sharedInterests.length > 1 ? 's' : ''}`
    );
  }
  if (a.mood && b.mood && a.mood === b.mood) {
    items.push('Same Campus Vibe');
  }
  return items;
}

function buildHintCard(profile: UserProfile, hintKind: HintKind): { label: string; text: string } {
  const dept = getDepartmentByCode(profile.departmentCode);
  switch (hintKind) {
    case 'school':
      return {
        label: 'School Hint',
        text: `🎓 My SUST School: ${dept ? SCHOOL_LABELS[dept.school].en : 'SUST Campus'}`,
      };
    case 'building':
      return {
        label: 'Building Hint',
        text: `🏢 Where I have classes: ${dept?.building ?? 'SUST Academic Area'}`,
      };
    case 'batch':
      return {
        label: 'Batch Hint',
        text: `📅 My SUST Session/Batch: ${profile.batch || '2022-23'}`,
      };
    case 'year':
      return {
        label: 'Year Hint',
        text: `📚 Currently in: ${profile.studyYear || '2nd Year'}`,
      };
    case 'fav_spot':
    default:
      return {
        label: 'Fav Campus Spot',
        text: `📍 My go-to SUST spot: ${profile.favSpot || 'Tong-er Cha Stall'}`,
      };
  }
}

function buildCluesForDept(deptCode: string): [string, string, string] {
  const dept = getDepartmentByCode(deptCode);
  const code = dept?.code || deptCode.toUpperCase() || 'CSE';
  const clue1 = `Clue 1 · School: ${dept ? SCHOOL_LABELS[dept.school].en : 'Applied Sciences & Tech'}`;
  const clue2 = `Clue 2 · Building: ${dept?.building || 'Dr. M. A. Wazed Miah IICT Building'}`;
  const clue3 = `Clue 3 · Code starts with "${code[0]}" (${code.length} letters)`;
  return [clue1, clue2, clue3];
}

const DEMO_REPLIES = [
  'Haha ekdom thik bolcho! Ajke SUST-e brishti hocchilo, Kilometre Road-e hata ekdom cinema lagchilo 🌧️',
  'Tong-er cha chara exam night survive kora impossible bhai ☕ tomar kon dept?',
  'IICT ar E-building-er moddhe doure class dhora-tai SUST-er real cardio 😅',
  'Amio exam vent korte ashchi! Mid ar assignment ekshathe pore geche ei week-e 📚',
  'Chetona 71-er shamne bikel-er batash-tai alada. Tumi ki campus-er hall-e thako naki Sylhet city-te?',
  'Solid point! Chaile amra Trust Stage unlock hole dept/batch swap korte pari 👀',
  'Btw "Guess My Dept" ba "This or That" poll try kore dekho composer-er buttons theke! 🎯',
];

export class Matchmaker {
  private clients = new Map<string, ClientConnection>();
  private rooms = new Map<string, ActiveRoom>();
  private onlineEmailHashes = new Set<string>();

  getOnlineCount(): number {
    return this.clients.size;
  }

  isEmailHashOnline(emailHash: string): boolean {
    return this.onlineEmailHashes.has(emailHash);
  }

  broadcastStats() {
    const payload = {
      type: 'stats',
      onlineCount: this.clients.size,
      totalVisits: store.getTotalVisits(),
    };
    for (const client of this.clients.values()) {
      sendJson(client.ws, payload);
    }
  }

  registerClient(ws: WebSocket, ip: string, emailHash?: string): ClientConnection {
    const sessionId = crypto.randomUUID();
    const mascot = pickRandomMascot();
    const ipKey = hashIdentifier(ip || sessionId);

    const verifiedUser = emailHash ? store.getVerifiedUser(emailHash) : undefined;

    const client: ClientConnection = {
      ws,
      sessionId,
      ipKey,
      emailHash: verifiedUser?.emailHash,
      mascot,
      profile: {
        sessionId,
        departmentCode: verifiedUser?.profile.departmentCode ?? 'CSE',
        studyYear: verifiedUser?.profile.studyYear ?? '2nd Year',
        batch: verifiedUser?.profile.batch ?? '2022-23',
        hall: verifiedUser?.profile.hall ?? 'Sylhet City / Mess',
        favSpot: verifiedUser?.profile.favSpot ?? 'Tong-er Cha Stall',
        mood: verifiedUser?.profile.mood ?? 'tong_cha',
        interests: verifiedUser?.profile.interests ?? ['Tech & Coding', 'Campus Memes'],
        nickname: verifiedUser?.profile.nickname ?? '',
        socialHandle: verifiedUser?.profile.socialHandle ?? '',
        autoRevealPrompt: verifiedUser?.profile.autoRevealPrompt ?? true,
        revealRules: verifiedUser?.profile.revealRules ?? {
          schoolType: 'stage1',
          department: 'manual',
          studyYear: 'stage1',
          hall: 'manual',
          interests: 'stage1',
          nickname: 'stage2',
          socialHandle: 'hidden',
        },
        verifiedSustMail: Boolean(verifiedUser),
        emailDomain: verifiedUser?.emailDomain,
        mascot,
      },
      scope: 'all_sust',
      topic: 'all',
      inQueue: false,
      queuedAt: 0,
      roomId: null,
      blockedPeers: new Set(),
    };

    this.clients.set(sessionId, client);
    if (verifiedUser) {
      this.onlineEmailHashes.add(verifiedUser.emailHash);
    }

    sendJson(ws, {
      type: 'welcome',
      sessionId,
      mascot,
      onlineCount: this.clients.size,
      totalVisits: store.getTotalVisits(),
    });
    this.broadcastStats();
    return client;
  }

  unregisterClient(sessionId: string) {
    const client = this.clients.get(sessionId);
    if (!client) return;

    this.leaveCurrentRoom(client, 'partner_left');
    this.clients.delete(sessionId);

    if (client.emailHash) {
      const stillOnline = Array.from(this.clients.values()).some(
        (c) => c.emailHash === client.emailHash
      );
      if (!stillOnline) {
        this.onlineEmailHashes.delete(client.emailHash);
      }
    }

    this.broadcastStats();
  }

  handleMessage(sessionId: string, raw: string) {
    const client = this.clients.get(sessionId);
    if (!client) return;

    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    const type = String(msg.type || '');

    switch (type) {
      case 'profile:sync': {
        const incoming = msg.profile as Partial<UserProfile> | undefined;
        if (incoming) {
          client.profile = {
            ...client.profile,
            ...incoming,
            sessionId: client.sessionId,
            mascot: client.mascot,
            verifiedSustMail: Boolean(client.emailHash),
          };
        }
        break;
      }

      case 'queue:join': {
        const ban = store.isBanned(client.emailHash || client.ipKey);
        if (ban) {
          sendJson(client.ws, {
            type: 'banned',
            reason: ban.reason,
            bannedUntil: ban.bannedUntil,
          });
          return;
        }
        if (msg.profile && typeof msg.profile === 'object') {
          client.profile = {
            ...client.profile,
            ...(msg.profile as Partial<UserProfile>),
            sessionId: client.sessionId,
            mascot: client.mascot,
          };
        }
        client.scope = (msg.scope as CampusScope) || client.scope;
        client.topic = (msg.topic as TopicKey) || client.topic;
        this.leaveCurrentRoom(client, 'partner_left');
        client.inQueue = true;
        client.queuedAt = Date.now();
        sendJson(client.ws, {
          type: 'queue:waiting',
          scope: client.scope,
          topic: client.topic,
          onlineCount: this.clients.size,
        });
        this.tryMatch(client);
        break;
      }

      case 'queue:leave': {
        client.inQueue = false;
        break;
      }

      case 'chat:next': {
        this.leaveCurrentRoom(client, 'partner_left');
        client.inQueue = true;
        client.queuedAt = Date.now();
        sendJson(client.ws, {
          type: 'queue:waiting',
          scope: client.scope,
          topic: client.topic,
          onlineCount: this.clients.size,
        });
        this.tryMatch(client);
        break;
      }

      case 'demo:start': {
        this.startDemoRoom(client);
        break;
      }

      case 'chat:message': {
        this.handleChatMessage(client, msg);
        break;
      }

      case 'chat:hint': {
        this.handleDropHint(client, String(msg.hintKind || 'fav_spot') as HintKind);
        break;
      }

      case 'chat:react': {
        this.handleReaction(client, String(msg.messageId || ''), String(msg.emoji || ''));
        break;
      }

      case 'chat:typing': {
        this.handleTyping(client, Boolean(msg.isTyping));
        break;
      }

      case 'chat:icebreaker': {
        this.handleRollIcebreaker(client);
        break;
      }

      case 'game:dept_start': {
        this.handleStartDeptGame(client, msg.mode === 'guess_partner' ? 'guess_partner' : 'guess_mine');
        break;
      }

      case 'game:dept_guess': {
        this.handleDeptGuess(client, String(msg.deptCode || ''));
        break;
      }

      case 'poll:create': {
        this.handleCreatePoll(client);
        break;
      }

      case 'poll:vote': {
        const choice = msg.choice === 'B' ? 'B' : 'A';
        this.handlePollVote(client, String(msg.pollId || ''), choice);
        break;
      }

      case 'reveal:offer': {
        this.handleRevealOffer(client, msg);
        break;
      }

      case 'reveal:respond': {
        this.handleRevealRespond(client, msg);
        break;
      }

      case 'chat:report': {
        this.handleReport(client, String(msg.reason || 'Inappropriate behavior'));
        break;
      }

      case 'buddy:add': {
        this.handleAddBuddy(client);
        break;
      }
    }
  }

  private scorePair(a: ClientConnection, b: ClientConnection): number {
    if (a.sessionId === b.sessionId) return -1;
    if (a.blockedPeers.has(b.ipKey) || b.blockedPeers.has(a.ipKey)) return -1;

    let score = 10;

    if (a.topic !== 'all' && b.topic !== 'all') {
      if (a.topic === b.topic) score += 20;
      else score -= 8;
    } else if (a.topic === b.topic) {
      score += 5;
    }

    const waitMs = Math.max(Date.now() - a.queuedAt, Date.now() - b.queuedAt);
    const strict = waitMs < 12000;

    const sameDept =
      a.profile.departmentCode.toUpperCase() === b.profile.departmentCode.toUpperCase();
    const sameBatch = a.profile.batch === b.profile.batch;

    const checkScope = (pref: CampusScope) => {
      if (pref === 'same_dept') return sameDept ? 25 : strict ? -100 : -5;
      if (pref === 'other_dept') return !sameDept ? 25 : strict ? -100 : -5;
      if (pref === 'same_batch') return sameBatch ? 25 : strict ? -100 : -5;
      return 10;
    };

    score += checkScope(a.scope);
    score += checkScope(b.scope);

    return score;
  }

  private tryMatch(seeker: ClientConnection) {
    if (!seeker.inQueue) return;

    let bestCandidate: ClientConnection | null = null;
    let bestScore = -1;

    for (const candidate of this.clients.values()) {
      if (!candidate.inQueue || candidate.roomId) continue;
      const score = this.scorePair(seeker, candidate);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = candidate;
      }
    }

    if (!bestCandidate || bestScore < 0) return;

    seeker.inQueue = false;
    bestCandidate.inQueue = false;

    const roomId = crypto.randomUUID();
    const icebreaker = pickRandomIcebreaker();
    const room: ActiveRoom = {
      id: roomId,
      participants: [seeker.sessionId, bestCandidate.sessionId],
      isDemo: false,
      messages: [],
      createdAt: Date.now(),
      icebreaker,
      highestStageNotified: 0,
      revealedBy: {
        [seeker.sessionId]: new Set(),
        [bestCandidate.sessionId]: new Set(),
      },
      pendingOffers: new Map(),
      activeGame: null,
      activePoll: null,
    };

    this.rooms.set(roomId, room);
    seeker.roomId = roomId;
    bestCandidate.roomId = roomId;

    const commonGround = computeCommonGround(seeker.profile, bestCandidate.profile);

    sendJson(seeker.ws, {
      type: 'match:found',
      roomId,
      isDemo: false,
      partnerMascot: bestCandidate.mascot,
      partnerMood: bestCandidate.profile.mood ?? 'tong_cha',
      partnerVerified: Boolean(bestCandidate.emailHash),
      icebreaker,
      commonGround,
    });
    sendJson(bestCandidate.ws, {
      type: 'match:found',
      roomId,
      isDemo: false,
      partnerMascot: seeker.mascot,
      partnerMood: seeker.profile.mood ?? 'tong_cha',
      partnerVerified: Boolean(seeker.emailHash),
      icebreaker,
      commonGround,
    });
  }

  private startDemoRoom(client: ClientConnection) {
    this.leaveCurrentRoom(client, 'partner_left');
    client.inQueue = false;

    const roomId = crypto.randomUUID();
    const demoMascot = pickRandomMascot();
    const icebreaker = pickRandomIcebreaker();
    const demoDeptCode = 'SWE';
    const demoInterests = ['Tech & Coding', 'Music', 'Campus Memes'];
    const demoBatch = '2022-23';
    const demoHall = 'Shah Paran Hall';
    const demoMood: MoodKey = 'tong_cha';

    const demoProfile: PartialRevealedProfile = {
      schoolType: 'Applied Sciences & Tech',
      department: 'SWE — Software Engineering',
      studyYear: '3rd Year (Batch 2022-23)',
      hall: demoHall,
      interests: demoInterests,
      nickname: 'Rafi (Demo)',
      socialHandle: '@sust_demo_sandbox',
    };

    const room: ActiveRoom = {
      id: roomId,
      participants: [client.sessionId, 'DEMO_BOT'],
      isDemo: true,
      demoMascot,
      demoMood,
      demoProfile,
      demoDeptCode,
      demoInterests,
      demoBatch,
      demoHall,
      messages: [],
      createdAt: Date.now(),
      icebreaker,
      highestStageNotified: 0,
      revealedBy: {
        [client.sessionId]: new Set(),
        DEMO_BOT: new Set(),
      },
      pendingOffers: new Map(),
      activeGame: null,
      activePoll: null,
    };

    this.rooms.set(roomId, room);
    client.roomId = roomId;

    const commonGround = computeCommonGround(client.profile, {
      departmentCode: demoDeptCode,
      batch: demoBatch,
      hall: demoHall,
      interests: demoInterests,
      mood: demoMood,
    });

    sendJson(client.ws, {
      type: 'match:found',
      roomId,
      isDemo: true,
      partnerMascot: demoMascot,
      partnerMood: demoMood,
      partnerVerified: true,
      icebreaker,
      commonGround,
    });

    setTimeout(() => {
      if (client.roomId !== roomId) return;
      const greeting: EphemeralMessage = {
        id: crypto.randomUUID(),
        senderSessionId: 'DEMO_BOT',
        text: 'Assalamu Alaikum! 👋 (Demo SUSTian Sandbox — real 2-tab matching o kaj kore! Chat korle Trust Stage unlock hobe, plus Hint, Poll, & Guess My Dept try koro!)',
        timestamp: Date.now(),
        reactions: {},
      };
      room.messages.push(greeting);
      sendJson(client.ws, {
        type: 'chat:message',
        message: {
          id: greeting.id,
          sender: 'partner',
          text: greeting.text,
          timestamp: greeting.timestamp,
          reactions: {},
        },
      });
      this.broadcastTrustProgress(room);
    }, 550);
  }

  private getPartner(room: ActiveRoom, sessionId: string): ClientConnection | null {
    const partnerId =
      room.participants[0] === sessionId ? room.participants[1] : room.participants[0];
    if (partnerId === 'DEMO_BOT') return null;
    return this.clients.get(partnerId) ?? null;
  }

  private broadcastTrustProgress(room: ActiveRoom) {
    const elapsedSeconds = Math.floor((Date.now() - room.createdAt) / 1000);
    const progress = computeTrustStage(room.messages.length, elapsedSeconds);
    let newlyUnlocked: TrustStage | null = null;

    if (progress.stage > room.highestStageNotified) {
      room.highestStageNotified = progress.stage;
      newlyUnlocked = progress.stage;
    }

    const payload = {
      type: 'trust:update',
      trust: {
        stage: progress.stage,
        messageCount: room.messages.length,
        nextThreshold: progress.nextThreshold,
        percent: progress.percent,
      },
      newlyUnlocked,
    };

    for (const pid of room.participants) {
      if (pid === 'DEMO_BOT') continue;
      const c = this.clients.get(pid);
      if (c) sendJson(c.ws, payload);
    }
  }

  private leaveCurrentRoom(client: ClientConnection, reason: 'partner_left' | 'reported') {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    client.roomId = null;

    if (!room) return;

    const partner = this.getPartner(room, client.sessionId);
    if (partner && partner.roomId === room.id) {
      partner.roomId = null;
      sendJson(partner.ws, {
        type: 'chat:ended',
        reason,
      });
    }

    // Zero-Snooping guarantee: wipe RAM room immediately
    room.messages.length = 0;
    this.rooms.delete(room.id);
  }

  private handleChatMessage(client: ClientConnection, msg: Record<string, unknown>) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const text = String(msg.text || '');
    const myRevealed = room.revealedBy[client.sessionId];
    const allowContacts = Boolean(myRevealed?.has('socialHandle'));

    const safety = checkMessageSafety(text, { allowContacts });
    if (!safety.allowed) {
      sendJson(client.ws, {
        type: 'safety:blocked',
        safety,
      });
      return;
    }

    const replyTo =
      msg.replyTo && typeof msg.replyTo === 'object'
        ? {
            id: String((msg.replyTo as Record<string, unknown>).id || ''),
            senderLabel: String((msg.replyTo as Record<string, unknown>).senderLabel || ''),
            text: String((msg.replyTo as Record<string, unknown>).text || '').slice(0, 140),
          }
        : undefined;

    const entry: EphemeralMessage = {
      id: crypto.randomUUID(),
      senderSessionId: client.sessionId,
      text: text.trim(),
      timestamp: Date.now(),
      kind: 'text',
      reactions: {},
      replyTo,
    };

    room.messages.push(entry);
    if (room.messages.length > 200) {
      room.messages.shift();
    }

    sendJson(client.ws, {
      type: 'chat:message',
      message: {
        id: entry.id,
        sender: 'me',
        text: entry.text,
        timestamp: entry.timestamp,
        kind: 'text',
        reactions: {},
        replyTo: entry.replyTo,
      },
    });

    this.broadcastTrustProgress(room);

    if (room.isDemo) {
      sendJson(client.ws, { type: 'chat:typing', isTyping: true });
      const delay = 750 + Math.floor(Math.random() * 600);
      setTimeout(() => {
        if (client.roomId !== room.id) return;
        sendJson(client.ws, { type: 'chat:typing', isTyping: false });

        // Demo bot occasionally reacts to user's message
        if (room.messages.length % 3 === 0) {
          const emoji = REACTION_EMOJIS[room.messages.length % REACTION_EMOJIS.length];
          if (!entry.reactions[emoji]) entry.reactions[emoji] = new Set();
          entry.reactions[emoji].add('DEMO_BOT');
          sendJson(client.ws, {
            type: 'chat:reaction',
            messageId: entry.id,
            reactions: this.serializeReactions(entry, client.sessionId),
          });
        }

        const replyText = DEMO_REPLIES[room.messages.length % DEMO_REPLIES.length];
        const botMsg: EphemeralMessage = {
          id: crypto.randomUUID(),
          senderSessionId: 'DEMO_BOT',
          text: replyText,
          timestamp: Date.now(),
          kind: 'text',
          reactions: {},
        };
        room.messages.push(botMsg);
        sendJson(client.ws, {
          type: 'chat:message',
          message: {
            id: botMsg.id,
            sender: 'partner',
            text: botMsg.text,
            timestamp: botMsg.timestamp,
            kind: 'text',
            reactions: {},
          },
        });
        this.broadcastTrustProgress(room);
      }, delay);
      return;
    }

    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, {
        type: 'chat:message',
        message: {
          id: entry.id,
          sender: 'partner',
          text: entry.text,
          timestamp: entry.timestamp,
          kind: 'text',
          reactions: {},
          replyTo: entry.replyTo,
        },
      });
    }
  }

  private handleDropHint(client: ClientConnection, hintKind: HintKind) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const hint = buildHintCard(client.profile, hintKind);
    const entry: EphemeralMessage = {
      id: crypto.randomUUID(),
      senderSessionId: client.sessionId,
      text: hint.text,
      timestamp: Date.now(),
      kind: 'hint',
      hintLabel: hint.label,
      reactions: {},
    };
    room.messages.push(entry);

    sendJson(client.ws, {
      type: 'chat:message',
      message: {
        id: entry.id,
        sender: 'me',
        text: entry.text,
        timestamp: entry.timestamp,
        kind: 'hint',
        hintLabel: entry.hintLabel,
        reactions: {},
      },
    });

    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, {
        type: 'chat:message',
        message: {
          id: entry.id,
          sender: 'partner',
          text: entry.text,
          timestamp: entry.timestamp,
          kind: 'hint',
          hintLabel: entry.hintLabel,
          reactions: {},
        },
      });
    } else if (room.isDemo) {
      setTimeout(() => {
        if (client.roomId !== room.id) return;
        const botHint: EphemeralMessage = {
          id: crypto.randomUUID(),
          senderSessionId: 'DEMO_BOT',
          text: '🏢 My Hint back: My classes are in Dr. M. A. Wazed Miah IICT Building!',
          timestamp: Date.now(),
          kind: 'hint',
          hintLabel: 'Building Hint',
          reactions: {},
        };
        room.messages.push(botHint);
        sendJson(client.ws, {
          type: 'chat:message',
          message: {
            id: botHint.id,
            sender: 'partner',
            text: botHint.text,
            timestamp: botHint.timestamp,
            kind: 'hint',
            hintLabel: botHint.hintLabel,
            reactions: {},
          },
        });
        this.broadcastTrustProgress(room);
      }, 750);
    }

    this.broadcastTrustProgress(room);
  }

  private serializeReactions(
    entry: EphemeralMessage,
    viewerSessionId: string
  ): Record<string, { me?: boolean; partner?: boolean }> {
    const out: Record<string, { me?: boolean; partner?: boolean }> = {};
    for (const [emoji, set] of Object.entries(entry.reactions)) {
      if (set.size === 0) continue;
      const me = set.has(viewerSessionId);
      const partner = Array.from(set).some((id) => id !== viewerSessionId);
      out[emoji] = { me, partner };
    }
    return out;
  }

  private handleReaction(client: ClientConnection, messageId: string, emoji: string) {
    if (!client.roomId || !messageId) return;
    if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) return;

    const room = this.rooms.get(client.roomId);
    if (!room) return;
    const entry = room.messages.find((m) => m.id === messageId);
    if (!entry) return;

    if (!entry.reactions[emoji]) {
      entry.reactions[emoji] = new Set();
    }
    if (entry.reactions[emoji].has(client.sessionId)) {
      entry.reactions[emoji].delete(client.sessionId);
    } else {
      entry.reactions[emoji].add(client.sessionId);
    }

    sendJson(client.ws, {
      type: 'chat:reaction',
      messageId: entry.id,
      reactions: this.serializeReactions(entry, client.sessionId),
    });

    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, {
        type: 'chat:reaction',
        messageId: entry.id,
        reactions: this.serializeReactions(entry, partner.sessionId),
      });
    }
  }

  private serializeGameFor(game: RoomDeptGame, viewerSessionId: string) {
    const isOwner = game.ownerSessionId === viewerSessionId;
    return {
      id: game.id,
      owner: isOwner ? 'me' : 'partner',
      clues: game.allClues.slice(0, game.unlockedClueCount),
      guesses: game.guesses,
      maxAttempts: game.maxAttempts,
      status: game.status,
      revealedDept: game.status !== 'active' ? game.secretDeptFull : undefined,
    };
  }

  private handleStartDeptGame(client: ClientConnection, mode: 'guess_mine' | 'guess_partner') {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const partner = this.getPartner(room, client.sessionId);

    // In Demo mode, default to letting the user guess the Demo SUSTian's dept (super fun!),
    // or if mode==='guess_mine' let Demo bot guess user's dept.
    if (room.isDemo) {
      if (mode === 'guess_partner') {
        const secretCode = room.demoDeptCode || 'SWE';
        const dept = getDepartmentByCode(secretCode);
        const game: RoomDeptGame = {
          id: crypto.randomUUID(),
          ownerSessionId: 'DEMO_BOT',
          guesserSessionId: client.sessionId,
          secretDeptCode: secretCode,
          secretDeptFull: dept ? `${dept.code} — ${dept.name}` : secretCode,
          allClues: buildCluesForDept(secretCode),
          unlockedClueCount: 1,
          guesses: [],
          maxAttempts: 3,
          status: 'active',
        };
        room.activeGame = game;
        sendJson(client.ws, {
          type: 'game:dept_update',
          game: this.serializeGameFor(game, client.sessionId),
        });
        return;
      }

      // Demo bot guesses the user's department!
      const myCode = client.profile.departmentCode.toUpperCase() || 'CSE';
      const myDept = getDepartmentByCode(myCode);
      const game: RoomDeptGame = {
        id: crypto.randomUUID(),
        ownerSessionId: client.sessionId,
        guesserSessionId: 'DEMO_BOT',
        secretDeptCode: myCode,
        secretDeptFull: myDept ? `${myDept.code} — ${myDept.name}` : myCode,
        allClues: buildCluesForDept(myCode),
        unlockedClueCount: 1,
        guesses: [],
        maxAttempts: 3,
        status: 'active',
      };
      room.activeGame = game;
      sendJson(client.ws, {
        type: 'game:dept_update',
        game: this.serializeGameFor(game, client.sessionId),
      });

      const botAttempts = myCode === 'CSE' ? ['EEE', 'CSE'] : ['CSE', myCode];
      botAttempts.forEach((guess, idx) => {
        setTimeout(() => {
          if (client.roomId !== room.id || room.activeGame?.id !== game.id || game.status !== 'active') {
            return;
          }
          game.guesses.push(guess);
          if (guess === game.secretDeptCode) {
            game.status = 'won';
            room.revealedBy[client.sessionId].add('department');
          } else {
            game.unlockedClueCount = Math.min(3, game.unlockedClueCount + 1);
            if (game.guesses.length >= game.maxAttempts) {
              game.status = 'failed';
            }
          }
          sendJson(client.ws, {
            type: 'game:dept_update',
            game: this.serializeGameFor(game, client.sessionId),
          });
        }, (idx + 1) * 1400);
      });
      return;
    }

    if (!partner) return;

    const myCode = client.profile.departmentCode.toUpperCase() || 'CSE';
    const myDept = getDepartmentByCode(myCode);
    const game: RoomDeptGame = {
      id: crypto.randomUUID(),
      ownerSessionId: client.sessionId,
      guesserSessionId: partner.sessionId,
      secretDeptCode: myCode,
      secretDeptFull: myDept ? `${myDept.code} — ${myDept.name}` : myCode,
      allClues: buildCluesForDept(myCode),
      unlockedClueCount: 1,
      guesses: [],
      maxAttempts: 3,
      status: 'active',
    };
    room.activeGame = game;

    sendJson(client.ws, {
      type: 'game:dept_update',
      game: this.serializeGameFor(game, client.sessionId),
    });
    sendJson(partner.ws, {
      type: 'game:dept_update',
      game: this.serializeGameFor(game, partner.sessionId),
    });
  }

  private handleDeptGuess(client: ClientConnection, rawGuess: string) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room || !room.activeGame) return;

    const game = room.activeGame;
    if (game.status !== 'active' || game.guesserSessionId !== client.sessionId) return;

    const guess = rawGuess.trim().toUpperCase();
    if (!guess) return;

    game.guesses.push(guess);

    if (guess === game.secretDeptCode) {
      game.status = 'won';
      room.revealedBy[game.ownerSessionId]?.add('department');
      // Also reveal department in partner's revealed profile panel!
      sendJson(client.ws, {
        type: 'reveal:update',
        partnerData: { department: game.secretDeptFull },
        fields: ['department'],
      });
    } else if (game.guesses.length >= game.maxAttempts) {
      game.status = 'failed';
      room.revealedBy[game.ownerSessionId]?.add('department');
      sendJson(client.ws, {
        type: 'reveal:update',
        partnerData: { department: game.secretDeptFull },
        fields: ['department'],
      });
    } else {
      game.unlockedClueCount = Math.min(3, game.unlockedClueCount + 1);
    }

    sendJson(client.ws, {
      type: 'game:dept_update',
      game: this.serializeGameFor(game, client.sessionId),
    });

    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, {
        type: 'game:dept_update',
        game: this.serializeGameFor(game, partner.sessionId),
      });
    }
  }

  private serializePollFor(poll: RoomPoll, viewerSessionId: string) {
    const partnerId = Object.keys(poll.votes).find((id) => id !== viewerSessionId);
    const myVote = poll.votes[viewerSessionId];
    const partnerVote = partnerId ? poll.votes[partnerId] : undefined;
    return {
      id: poll.id,
      question: poll.question,
      optionA: poll.optionA,
      optionB: poll.optionB,
      myVote,
      partnerVoted: Boolean(partnerVote),
      partnerVote: poll.resolved ? partnerVote : undefined,
      resolved: poll.resolved,
    };
  }

  private handleCreatePoll(client: ClientConnection) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const picked = pickRandomPoll(room.lastPollQuestion);
    room.lastPollQuestion = picked.question;

    const poll: RoomPoll = {
      id: crypto.randomUUID(),
      question: picked.question,
      optionA: picked.optionA,
      optionB: picked.optionB,
      votes: {},
      resolved: false,
    };
    room.activePoll = poll;

    sendJson(client.ws, {
      type: 'poll:update',
      poll: this.serializePollFor(poll, client.sessionId),
    });

    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, {
        type: 'poll:update',
        poll: this.serializePollFor(poll, partner.sessionId),
      });
    }
  }

  private handlePollVote(client: ClientConnection, pollId: string, choice: 'A' | 'B') {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room || !room.activePoll || room.activePoll.id !== pollId) return;

    const poll = room.activePoll;
    if (poll.resolved) return;

    poll.votes[client.sessionId] = choice;

    const partner = this.getPartner(room, client.sessionId);
    const partnerKey = room.isDemo ? 'DEMO_BOT' : partner?.sessionId;

    if (partnerKey && poll.votes[partnerKey]) {
      poll.resolved = true;
    }

    sendJson(client.ws, {
      type: 'poll:update',
      poll: this.serializePollFor(poll, client.sessionId),
    });

    if (partner) {
      sendJson(partner.ws, {
        type: 'poll:update',
        poll: this.serializePollFor(poll, partner.sessionId),
      });
    } else if (room.isDemo && !poll.votes['DEMO_BOT']) {
      setTimeout(() => {
        if (client.roomId !== room.id || room.activePoll?.id !== poll.id) return;
        poll.votes['DEMO_BOT'] = Math.random() < 0.6 ? choice : choice === 'A' ? 'B' : 'A';
        poll.resolved = true;
        sendJson(client.ws, {
          type: 'poll:update',
          poll: this.serializePollFor(poll, client.sessionId),
        });
      }, 800);
    }
  }

  private handleTyping(client: ClientConnection, isTyping: boolean) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room || room.isDemo) return;
    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, { type: 'chat:typing', isTyping });
    }
  }

  private handleRollIcebreaker(client: ClientConnection) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;
    const nextPrompt = pickRandomIcebreaker(room.icebreaker);
    room.icebreaker = nextPrompt;

    sendJson(client.ws, { type: 'chat:icebreaker', prompt: nextPrompt });
    const partner = this.getPartner(room, client.sessionId);
    if (partner) {
      sendJson(partner.ws, { type: 'chat:icebreaker', prompt: nextPrompt });
    }
  }

  private handleRevealOffer(client: ClientConnection, msg: Record<string, unknown>) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const mode = msg.mode === 'one_way' ? 'one_way' : 'mutual';
    const fields = (Array.isArray(msg.fields) ? msg.fields : []) as RevealFieldKey[];
    if (fields.length === 0) return;

    const partner = this.getPartner(room, client.sessionId);

    if (mode === 'one_way') {
      const revealedSet = room.revealedBy[client.sessionId];
      for (const f of fields) revealedSet.add(f);
      const data = extractRevealedFields(client.profile, fields);

      sendJson(client.ws, {
        type: 'reveal:sent',
        mode: 'one_way',
        fields,
      });

      if (partner) {
        sendJson(partner.ws, {
          type: 'reveal:update',
          partnerData: data,
          fields,
        });
      }
      return;
    }

    const offerId = crypto.randomUUID();
    room.pendingOffers.set(offerId, {
      id: offerId,
      fromSessionId: client.sessionId,
      mode: 'mutual',
      fields,
    });

    sendJson(client.ws, {
      type: 'reveal:offer_sent',
      offer: {
        id: offerId,
        from: 'me',
        mode: 'mutual',
        fields,
        status: 'pending',
        createdAt: Date.now(),
      },
    });

    if (room.isDemo && room.demoProfile) {
      setTimeout(() => {
        if (client.roomId !== room.id) return;
        const mySet = room.revealedBy[client.sessionId];
        for (const f of fields) mySet.add(f);
        const demoSlice: PartialRevealedProfile = {};
        for (const f of fields) {
          (demoSlice as Record<string, unknown>)[f] = (
            room.demoProfile as Record<string, unknown>
          )[f];
        }
        sendJson(client.ws, {
          type: 'reveal:resolved',
          offerId,
          status: 'accepted',
          partnerData: demoSlice,
          fields,
        });
      }, 900);
      return;
    }

    if (partner) {
      sendJson(partner.ws, {
        type: 'reveal:offer_received',
        offer: {
          id: offerId,
          from: 'partner',
          mode: 'mutual',
          fields,
          status: 'pending',
          createdAt: Date.now(),
        },
      });
    }
  }

  private handleRevealRespond(client: ClientConnection, msg: Record<string, unknown>) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const offerId = String(msg.offerId || '');
    const accept = Boolean(msg.accept);
    const offer = room.pendingOffers.get(offerId);
    if (!offer) return;
    room.pendingOffers.delete(offerId);

    const initiator = this.clients.get(offer.fromSessionId);
    if (!initiator) return;

    if (!accept) {
      sendJson(initiator.ws, {
        type: 'reveal:resolved',
        offerId,
        status: 'declined',
      });
      sendJson(client.ws, {
        type: 'reveal:resolved',
        offerId,
        status: 'declined',
      });
      return;
    }

    for (const f of offer.fields) {
      room.revealedBy[initiator.sessionId].add(f);
      room.revealedBy[client.sessionId].add(f);
    }

    const initiatorData = extractRevealedFields(initiator.profile, offer.fields);
    const responderData = extractRevealedFields(client.profile, offer.fields);

    sendJson(initiator.ws, {
      type: 'reveal:resolved',
      offerId,
      status: 'accepted',
      partnerData: responderData,
      fields: offer.fields,
    });
    sendJson(client.ws, {
      type: 'reveal:resolved',
      offerId,
      status: 'accepted',
      partnerData: initiatorData,
      fields: offer.fields,
    });
  }

  private handleReport(client: ClientConnection, reason: string) {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    const partner = this.getPartner(room, client.sessionId);
    const targetKey = partner
      ? partner.emailHash || partner.ipKey
      : 'DEMO_BOT_SANDBOX';

    const captured = room.messages.map((m) => ({
      sender: m.senderSessionId === client.sessionId ? 'reporter' : 'reported',
      text: m.text,
      timestamp: m.timestamp,
    }));

    if (partner) {
      client.blockedPeers.add(partner.ipKey);
      partner.blockedPeers.add(client.ipKey);
    }

    const { banTriggered } = store.recordReport({
      reportedSessionKey: targetKey,
      reporterKey: client.emailHash || client.ipKey,
      reporterVerified: Boolean(client.emailHash),
      reason,
      messages: captured,
    });

    if (partner && banTriggered) {
      sendJson(partner.ws, {
        type: 'banned',
        reason: 'Automatic moderation ban triggered due to multiple weighted reports.',
      });
    }

    this.leaveCurrentRoom(client, 'reported');

    sendJson(client.ws, {
      type: 'report:confirmed',
      capturedCount: Math.min(captured.length, 45),
    });
  }

  private handleAddBuddy(client: ClientConnection) {
    if (!client.emailHash) {
      sendJson(client.ws, {
        type: 'buddy:auth_required',
        message: 'Verify your official @student.sust.edu mail to add Saved Friends.',
      });
      return;
    }
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room) return;

    if (room.isDemo && room.demoMascot) {
      const saved = store.addBuddy(client.emailHash, {
        partnerHash: 'demo-sust-swe-partner',
        mascotName: room.demoMascot.name,
        mascotEmoji: room.demoMascot.emoji,
        departmentCode: 'SWE',
        nickname: 'Rafi (Demo)',
        studyYear: '3rd Year',
      });
      sendJson(client.ws, { type: 'buddy:added', buddy: saved });
      return;
    }

    const partner = this.getPartner(room, client.sessionId);
    if (!partner) return;

    const saved = store.addBuddy(client.emailHash, {
      partnerHash: partner.emailHash || partner.ipKey,
      mascotName: partner.mascot.name,
      mascotEmoji: partner.mascot.emoji,
      departmentCode: partner.profile.departmentCode,
      nickname: partner.profile.nickname || undefined,
      studyYear: partner.profile.studyYear,
    });

    sendJson(client.ws, { type: 'buddy:added', buddy: saved });
    sendJson(partner.ws, {
      type: 'buddy:partner_added_you',
      mascotName: client.mascot.name,
    });
  }
}

export const matchmaker = new Matchmaker();
