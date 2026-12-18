export type ThemeMode = 'purple' | 'light' | 'dark';
export type LangMode = 'bn' | 'en';

export type SchoolKey =
  | 'applied_sciences'
  | 'physical_sciences'
  | 'life_sciences'
  | 'social_sciences'
  | 'business';

export interface SustDepartment {
  code: string;
  name: string;
  shortName: string;
  school: SchoolKey;
  schoolLabel: string;
  building: string;
  popular?: boolean;
}

export type CampusScope = 'all_sust' | 'same_dept' | 'other_dept' | 'same_batch';
export type TopicKey = 'all' | 'exam_vent' | 'tech' | 'deep_talk' | 'hobbies';

export type MoodKey =
  | 'tong_cha'
  | 'exam_stressed'
  | 'late_night'
  | 'rainy_vibe'
  | 'just_bored'
  | 'senior_advice';

export type TrustStage = 0 | 1 | 2 | 3;

export type HintKind = 'school' | 'building' | 'batch' | 'fav_spot' | 'year';

export type RevealStage = 'hidden' | 'stage1' | 'stage2' | 'manual';

export type RevealFieldKey =
  | 'schoolType'
  | 'department'
  | 'studyYear'
  | 'hall'
  | 'interests'
  | 'nickname'
  | 'socialHandle';

export type RevealRules = Record<RevealFieldKey, RevealStage>;

export interface UserProfile {
  sessionId: string;
  departmentCode: string; // e.g. 'CSE' or 'SUST' (general)
  studyYear: string; // '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Masters / Grad'
  batch: string; // e.g. '2022-23'
  hall: string;
  favSpot?: string;
  mood?: MoodKey;
  interests: string[];
  nickname: string;
  socialHandle: string;
  autoRevealPrompt: boolean;
  revealRules: RevealRules;
  verifiedSustMail: boolean;
  emailDomain?: string;
  mascot?: {
    name: string;
    emoji: string;
  };
}

export interface PartialRevealedProfile {
  schoolType?: string;
  department?: string;
  studyYear?: string;
  hall?: string;
  interests?: string[];
  nickname?: string;
  socialHandle?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'partner' | 'system';
  text: string;
  timestamp: number;
  kind?: 'text' | 'hint';
  hintLabel?: string;
  reactions?: Record<string, { me?: boolean; partner?: boolean }>;
  replyTo?: {
    id: string;
    senderLabel: string;
    text: string;
  };
}

export interface TrustProgress {
  stage: TrustStage;
  messageCount: number;
  nextThreshold: number | null;
  percent: number;
}

export interface DeptGuessGameState {
  id: string;
  owner: 'me' | 'partner';
  clues: string[];
  guesses: string[];
  maxAttempts: number;
  status: 'active' | 'won' | 'failed';
  revealedDept?: string;
}

export interface SustPollState {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  myVote?: 'A' | 'B';
  partnerVoted: boolean;
  partnerVote?: 'A' | 'B';
  resolved: boolean;
}

export interface RevealOffer {
  id: string;
  from: 'me' | 'partner';
  mode: 'mutual' | 'one_way';
  fields: RevealFieldKey[];
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface SavedBuddy {
  id: string;
  partnerHash: string;
  mascotName: string;
  mascotEmoji: string;
  departmentCode: string;
  nickname?: string;
  studyYear?: string;
  addedAt: number;
  online?: boolean;
}

export interface SafetyCheckResult {
  allowed: boolean;
  reasonCode?: 'creep_spam' | 'profanity' | 'stage0_contact_blocked' | 'empty' | 'too_long';
  reasonEn?: string;
  reasonBn?: string;
  matchedHint?: string;
}
