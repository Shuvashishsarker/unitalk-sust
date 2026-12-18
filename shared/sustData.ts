import type { SustDepartment, SchoolKey, RevealRules, RevealFieldKey, MoodKey } from './types';

export const ALLOWED_SUST_DOMAINS = ['student.sust.edu', 'sust.edu'] as const;

export const SCHOOL_LABELS: Record<SchoolKey, { en: string; bn: string }> = {
  applied_sciences: { en: 'Applied Sciences & Tech', bn: 'অ্যাপ্লায়েড সায়েন্সেস অ্যান্ড টেক' },
  physical_sciences: { en: 'Physical Sciences', bn: 'ফিজিক্যাল সায়েন্সেস' },
  life_sciences: { en: 'Life Sciences', bn: 'লাইফ সায়েন্সেস' },
  social_sciences: { en: 'Social Sciences', bn: 'সোশ্যাল সায়েন্সেস' },
  business: { en: 'Management & Business', bn: 'ম্যানেজমেন্ট অ্যান্ড বিজনেস' },
};

export const SUST_DEPARTMENTS: SustDepartment[] = [
  // School of Applied Sciences & Technology (10)
  {
    code: 'CSE',
    name: 'Computer Science & Engineering',
    shortName: 'CSE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Dr. M. A. Wazed Miah IICT Building',
    popular: true,
  },
  {
    code: 'SWE',
    name: 'Software Engineering',
    shortName: 'SWE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Dr. M. A. Wazed Miah IICT Building',
    popular: true,
  },
  {
    code: 'EEE',
    name: 'Electrical & Electronic Engineering',
    shortName: 'EEE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Dr. M. A. Wazed Miah IICT Building',
    popular: true,
  },
  {
    code: 'IPE',
    name: 'Industrial & Production Engineering',
    shortName: 'IPE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building A',
    popular: true,
  },
  {
    code: 'CEE',
    name: 'Civil & Environmental Engineering',
    shortName: 'CEE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building A',
    popular: true,
  },
  {
    code: 'ARC',
    name: 'Architecture',
    shortName: 'ARC',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building A',
    popular: true,
  },
  {
    code: 'CEP',
    name: 'Chemical Engineering & Polymer Science',
    shortName: 'CEP',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building B',
  },
  {
    code: 'FET',
    name: 'Food Engineering & Tea Technology',
    shortName: 'FET',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building E',
  },
  {
    code: 'MEE',
    name: 'Mechanical Engineering',
    shortName: 'MEE',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building A',
  },
  {
    code: 'PME',
    name: 'Petroleum & Mining Engineering',
    shortName: 'PME',
    school: 'applied_sciences',
    schoolLabel: 'Applied Sciences & Tech',
    building: 'Academic Building B',
  },

  // School of Physical Sciences (6)
  {
    code: 'PHY',
    name: 'Physics',
    shortName: 'PHY',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building A',
    popular: true,
  },
  {
    code: 'CHE',
    name: 'Chemistry',
    shortName: 'CHE',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building B',
  },
  {
    code: 'MAT',
    name: 'Mathematics',
    shortName: 'MAT',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building C',
    popular: true,
  },
  {
    code: 'STA',
    name: 'Statistics',
    shortName: 'STA',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building C',
  },
  {
    code: 'GEE',
    name: 'Geography & Environment',
    shortName: 'GEE',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building E',
  },
  {
    code: 'OCG',
    name: 'Oceanography',
    shortName: 'OCG',
    school: 'physical_sciences',
    schoolLabel: 'Physical Sciences',
    building: 'Academic Building E',
  },

  // School of Life Sciences (3)
  {
    code: 'BMB',
    name: 'Biochemistry & Molecular Biology',
    shortName: 'BMB',
    school: 'life_sciences',
    schoolLabel: 'Life Sciences',
    building: 'Academic Building E',
    popular: true,
  },
  {
    code: 'GEB',
    name: 'Genetic Engineering & Biotechnology',
    shortName: 'GEB',
    school: 'life_sciences',
    schoolLabel: 'Life Sciences',
    building: 'Academic Building E',
  },
  {
    code: 'FES',
    name: 'Forestry & Environmental Science',
    shortName: 'FES',
    school: 'life_sciences',
    schoolLabel: 'Life Sciences',
    building: 'Academic Building E',
  },

  // School of Social Sciences (8)
  {
    code: 'ECO',
    name: 'Economics',
    shortName: 'ECO',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building C',
    popular: true,
  },
  {
    code: 'ENG',
    name: 'English',
    shortName: 'ENG',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
    popular: true,
  },
  {
    code: 'PSS',
    name: 'Political Studies',
    shortName: 'PSS',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },
  {
    code: 'PAD',
    name: 'Public Administration',
    shortName: 'PAD',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },
  {
    code: 'SOC',
    name: 'Sociology',
    shortName: 'SOC',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },
  {
    code: 'SCW',
    name: 'Social Work',
    shortName: 'SCW',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },
  {
    code: 'ANP',
    name: 'Anthropology',
    shortName: 'ANP',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },
  {
    code: 'BNG',
    name: 'Bangla',
    shortName: 'BNG',
    school: 'social_sciences',
    schoolLabel: 'Social Sciences',
    building: 'Academic Building D',
  },

  // School of Management & Business Administration (1)
  {
    code: 'BBA',
    name: 'Business Administration',
    shortName: 'BBA',
    school: 'business',
    schoolLabel: 'Management & Business',
    building: 'Academic Building C',
    popular: true,
  },
];

export const POPULAR_DEPARTMENTS = SUST_DEPARTMENTS.filter((d) => d.popular);

export function getDepartmentByCode(code: string): SustDepartment | undefined {
  return SUST_DEPARTMENTS.find((d) => d.code.toUpperCase() === code.toUpperCase());
}

export const STUDY_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Masters / Grad',
] as const;

export const SUST_BATCHES = [
  '2024-25',
  '2023-24',
  '2022-23',
  '2021-22',
  '2020-21',
  '2019-20',
  'Senior / Alumni',
] as const;

export const SUST_HALLS = [
  'Shah Paran Hall',
  'Bangabandhu Sheikh Mujibur Rahman Hall',
  'Syed Mujtaba Ali Hall',
  'Begum Sirajunnesa Chowdhury Hall',
  'Jahanara Imam Hall',
  'Begum Fazilatunnesa Mujib Hall',
  'Sylhet City / Mess',
] as const;

export const INTEREST_TAGS = [
  'Tech & Coding',
  'Movies & Series',
  'Music',
  'Cricket & Football',
  'Books',
  'Campus Memes',
  'Photography',
  'Career & Abroad',
] as const;

export const DEFAULT_REVEAL_RULES: RevealRules = {
  schoolType: 'stage1',
  department: 'manual',
  studyYear: 'stage1',
  hall: 'manual',
  interests: 'stage1',
  nickname: 'stage2',
  socialHandle: 'hidden',
};

export const REVEAL_FIELD_META: Record<
  RevealFieldKey,
  { labelEn: string; labelBn: string }
> = {
  schoolType: { labelEn: 'School / Faculty', labelBn: 'স্কুল / অনুষদ' },
  department: { labelEn: 'Department', labelBn: 'ডিপার্টমেন্ট' },
  studyYear: { labelEn: 'Study Year / Batch', labelBn: 'ইয়ার / ব্যাচ' },
  hall: { labelEn: 'Hall / Residence', labelBn: 'হল / আবাসন' },
  interests: { labelEn: 'Interests', labelBn: 'আগ্রহ (Interests)' },
  nickname: { labelEn: 'Nickname', labelBn: 'ডাকনাম (Nickname)' },
  socialHandle: { labelEn: 'Social Handle', labelBn: 'সোশ্যাল হ্যান্ডেল' },
};

export const SUST_MASCOTS = [
  { name: 'Rainy Owl', emoji: '🦉' },
  { name: 'Tong Panda', emoji: '🐼' },
  { name: 'Kilometre Cat', emoji: '🐱' },
  { name: 'Chetona Fox', emoji: '🦊' },
  { name: 'Sylhet Koala', emoji: '🐨' },
  { name: 'IICT Penguin', emoji: '🐧' },
  { name: 'Library Otter', emoji: '🦦' },
  { name: 'Tea-Garden Bear', emoji: '🐻' },
  { name: 'E-Building Duck', emoji: '🦆' },
  { name: 'Chhatri Rabbit', emoji: '🐰' },
  { name: 'SUST Red Panda', emoji: '🐾' },
  { name: 'Coffee Hedgehog', emoji: '🦔' },
] as const;

export function pickRandomMascot() {
  return SUST_MASCOTS[Math.floor(Math.random() * SUST_MASCOTS.length)];
}

export const SUST_ICEBREAKERS = [
  'Tong-er cha naki E-building canteen-er singara — kon ta beshi favourite?',
  "Chetona '71-er shamne bikel-e adda naki Kilometre Road-e brishti'r moddhe hata?",
  'Central Library-te ashole porashona hoy, naki shudhu AC ar sleep?',
  'Exam sesh hole first kon ta korba — Sylhet tour, series binge, naki 14 ghonta ghum?',
  'SUST-e ashar por best campus memory kon ta ekhon porjonto?',
  'Movie, series, naki gaming: term test sesh hole kon ta aage?',
  'Bristi-bheja SUST campus — 10/10 vibe naki 8:00 AM class-e jete kosto?',
  'IICT building ba lab-e shobcheye boro overnight struggle story ki?',
  'Freshers der jonno ekta 100% honest SUST survival tip ki diba?',
  'SUST-er kon jayga ta tomar comfort spot — Shaheed Minar, Golchottor, naki Food Court?',
  'Semester drop-er kotha koto bar bhebecho ei term-e? 😅',
  'Rat 2 tay khida lagle SUST gate-er bahire kon dokan ta best?',
] as const;

export function pickRandomIcebreaker(exclude?: string): string {
  const pool = SUST_ICEBREAKERS.filter((item) => item !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] ?? SUST_ICEBREAKERS[0];
}

export const SUST_LANDMARKS_MARQUEE = [
  'CSE · IICT',
  'Kilometre Road',
  "Chetona '71",
  'EEE · SUST',
  'SWE · SUST',
  'Shaheed Minar',
  'Central Library',
  'Shah Paran Hall',
  'BBA · SUST',
  'ARC · SUST',
  'Tong-er Cha',
  'PHY · SUST',
  'ECO · SUST',
  'IPE · SUST',
  'CEE · SUST',
  'BMB · SUST',
  'ENG · SUST',
  'Syed Mujtaba Ali Hall',
  'Begum Sirajunnesa Hall',
  'Food Court',
];

export const QUICK_EMOJIS = [
  '😂', '😅', '🔥', '☕', '🌧️', '📚', '💻', '🎧',
  '🙌', '👀', '💀', '✨', '🫠', '🤝', '🎯', '🍕',
  '⚽', '🏏', '🎬', '🦉', '🐼', '🐱', '🦊', '💙',
];

export const REACTION_EMOJIS = ['😂', '🔥', '☕', '💯', '❤️'] as const;

export const SUST_MOODS: Array<{
  key: MoodKey;
  emoji: string;
  labelEn: string;
  labelBn: string;
}> = [
  { key: 'tong_cha', emoji: '☕', labelEn: 'Tong Cha Mood', labelBn: 'টং-এর চা মুড' },
  { key: 'exam_stressed', emoji: '😵', labelEn: 'Exam Stressed', labelBn: 'এক্সাম স্ট্রেসড' },
  { key: 'late_night', emoji: '🌙', labelEn: 'Late Night Owl', labelBn: 'রাতজাগা আড্ডা' },
  { key: 'rainy_vibe', emoji: '🌧️', labelEn: 'Rainy Campus Vibe', labelBn: 'বৃষ্টির ক্যাম্পাস' },
  { key: 'just_bored', emoji: '🫠', labelEn: 'Just Bored', labelBn: 'বোর লাগছে' },
  { key: 'senior_advice', emoji: '🎓', labelEn: 'Need / Give Advice', labelBn: 'সিনিয়র অ্যাডভাইস' },
];

export function getMoodMeta(key?: MoodKey) {
  return SUST_MOODS.find((m) => m.key === key) ?? SUST_MOODS[0];
}

export const SUST_FAV_SPOTS = [
  'Tong-er Cha Stall',
  'Kilometre Road',
  "Chetona '71",
  'Central Library',
  'Shaheed Minar',
  'Golchottor',
  'Food Court',
  'IICT Rooftop / Lobby',
  'E-Building Canteen',
] as const;

export const SUST_THIS_OR_THAT_POLLS: Array<{
  question: string;
  optionA: string;
  optionB: string;
}> = [
  {
    question: 'Ultimate SUST Break Snack?',
    optionA: '☕ Tong-er Cha',
    optionB: '🥟 E-Bldg Singara',
  },
  {
    question: 'Rainy Morning at SUST?',
    optionA: '🌧️ Skip 8AM & Sleep',
    optionB: '☂️ Wet Walk on Kilo Road',
  },
  {
    question: 'Best Evening Adda Spot?',
    optionA: "🗿 Chetona '71",
    optionB: '🛣️ Kilometre Road',
  },
  {
    question: 'Exam Prep Headquarters?',
    optionA: '❄️ Central Library AC',
    optionB: '🛏️ Hall / Mess Room',
  },
  {
    question: 'Harder SUST Struggle?',
    optionA: '💻 Overnight IICT Lab',
    optionB: '💀 3 Term Tests in 1 Week',
  },
  {
    question: 'Semester Break Sylhet Plan?',
    optionA: '🚤 Ratargul / Jaflong',
    optionB: '🎬 14h Sleep & Series',
  },
  {
    question: 'Campus Icon Showdown?',
    optionA: '🏛️ Shaheed Minar',
    optionB: '⭕ Golchottor',
  },
];

export function pickRandomPoll(excludeQuestion?: string) {
  const pool = SUST_THIS_OR_THAT_POLLS.filter((p) => p.question !== excludeQuestion);
  return pool[Math.floor(Math.random() * pool.length)] ?? SUST_THIS_OR_THAT_POLLS[0];
}

export function computeTrustStage(messageCount: number, elapsedSeconds: number): {
  stage: 0 | 1 | 2 | 3;
  nextThreshold: number | null;
  percent: number;
} {
  // Thresholds designed so active chats progress smoothly:
  // Stage 1: 6 messages (or 180s), Stage 2: 14 messages (or 480s), Stage 3: 22 messages (or 720s)
  if (messageCount >= 22 || elapsedSeconds >= 720) {
    return { stage: 3, nextThreshold: null, percent: 100 };
  }
  if (messageCount >= 14 || elapsedSeconds >= 480) {
    return {
      stage: 2,
      nextThreshold: 22,
      percent: Math.min(99, Math.round(66 + ((messageCount - 14) / 8) * 33)),
    };
  }
  if (messageCount >= 6 || elapsedSeconds >= 180) {
    return {
      stage: 1,
      nextThreshold: 14,
      percent: Math.min(65, Math.round(33 + ((messageCount - 6) / 8) * 32)),
    };
  }
  return {
    stage: 0,
    nextThreshold: 6,
    percent: Math.min(32, Math.round((messageCount / 6) * 32)),
  };
}

export function isValidSustEmail(email: string): { valid: boolean; domain?: string; reason?: string } {
  const trimmed = email.trim().toLowerCase();
  const match = trimmed.match(/^[^\s@]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  if (!match) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }
  const domain = match[1];
  if (domain === 'gmail.com' || domain === 'yahoo.com' || domain === 'outlook.com') {
    return {
      valid: false,
      domain,
      reason: 'Personal @gmail.com / public emails are blocked. Use your official @student.sust.edu or @sust.edu mail.',
    };
  }
  const allowed = ALLOWED_SUST_DOMAINS.some(
    (d) => domain === d || domain.endsWith(`.${d}`)
  );
  if (!allowed) {
    return {
      valid: false,
      domain,
      reason: 'Only official SUST Google Workspace domains (@student.sust.edu, @sust.edu) are allowed.',
    };
  }
  return { valid: true, domain };
}
