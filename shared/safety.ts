import type { SafetyCheckResult } from './types';

const CREEP_SPAM_PATTERNS: Array<{ re: RegExp; hint: string }> = [
  { re: /\b(m\s*(or|\/|\\|and)\s*f|f\s*(or|\/|\\|and)\s*m)\b/i, hint: 'm/f spam' },
  { re: /\b(a\/?s\/?l)\b/i, hint: 'asl spam' },
  { re: /\b(boy\s+or\s+girl|girl\s+or\s+boy|male\s+or\s+female|female\s+or\s+male)\b/i, hint: 'gender probe' },
  { re: /\b(chele\s*(na|naki)\s*meye|meye\s*(na|naki)\s*chele|sele\s*(na|naki)\s*meye)\b/i, hint: 'chele/meye spam' },
  { re: /\b(looking\s+for\s+(gf|bf|girlfriend|boyfriend|date|hookup|fwb))\b/i, hint: 'dating solicitation' },
  { re: /\b(send\s+(nudes|pics|bob|vagene)|sex\s*chat|horny|dtf|nudes\??)\b/i, hint: 'creep spam' },
  { re: /\b(tumi\s+ki\s+(meye|chele|single)\??)\b/i, hint: 'anti-dating filter' },
  { re: /\b(gf\s+lagbe|bf\s+lagbe|prem\s+korbo|date\s+korba)\b/i, hint: 'dating spam' },
];

const PROFANITY_PATTERNS: Array<{ re: RegExp; hint: string }> = [
  { re: /\b(fuck(ing|er|ed)?|motherfucker|bitch|asshole|bastard|slut|whore|cunt|dickhead)\b/i, hint: 'profanity' },
  { re: /\b(madarchod|bhenchod|choda|chudi|khanki|magi|baler|baaler|shala|kuttar\s*baccha|haramzada|bokachoda)\b/i, hint: 'Banglish profanity' },
  { re: /(মাগি|খানকি|মাদারচোদ|বাল|চোদা|হারামজাদা|বোকাচোদা)/u, hint: 'Bangla profanity' },
];

const STAGE0_CONTACT_PATTERNS: Array<{ re: RegExp; hint: string }> = [
  // Bangladesh mobile numbers: 013..019 (11 digits) or +8801...
  { re: /(?:\+?880|0)1[3-9][\s.-]?\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b/, hint: 'phone number' },
  // Generic 10-13 digit phone strings
  { re: /\b\d{4}[\s.-]?\d{3}[\s.-]?\d{4}\b/, hint: 'phone number' },
  // URLs and common social/messaging invite links
  { re: /\bhttps?:\/\/\S+/i, hint: 'external link' },
  { re: /\b(?:t\.me|wa\.me|fb\.com|facebook\.com|instagram\.com|ig\.me|discord\.gg|snapchat\.com|m\.me)\/\S+/i, hint: 'social link' },
  { re: /\b(?:whatsapp|telegram|insta|instagram|snap|facebook|fb)\s*(?:id|number|num|handle|user|name)?\s*[:=-]\s*\S+/i, hint: 'off-platform handle' },
  { re: /(?:^|\s)@[a-z0-9._]{3,30}\b/i, hint: 'social handle' },
  // Email addresses in chat
  { re: /\b[^\s@]+@[^\s@]+\.[a-z]{2,}\b/i, hint: 'email address' },
];

export interface SafetyOptions {
  allowContacts?: boolean;
}

export function checkMessageSafety(
  rawText: string,
  options: SafetyOptions = {}
): SafetyCheckResult {
  const text = rawText.trim();
  if (!text) {
    return {
      allowed: false,
      reasonCode: 'empty',
      reasonEn: 'Message cannot be empty.',
      reasonBn: 'খালি মেসেজ পাঠানো যাবে না।',
    };
  }
  if (text.length > 1000) {
    return {
      allowed: false,
      reasonCode: 'too_long',
      reasonEn: 'Message is too long (max 1000 characters).',
      reasonBn: 'মেসেজ খুব বড় (সর্বোচ্চ ১০০০ অক্ষর)।',
    };
  }

  for (const { re, hint } of CREEP_SPAM_PATTERNS) {
    if (re.test(text)) {
      return {
        allowed: false,
        reasonCode: 'creep_spam',
        reasonEn: 'Blocked (creep spam): UniTalk SUST is strictly anti-dating — no M/F, ASL, or flirting spam.',
        reasonBn: 'ব্লকড (creep spam): UniTalk SUST সম্পূর্ণ অ্যান্টি-ডেটিং — M/F, ASL বা ফ্লার্টিং স্প্যাম নিষিদ্ধ।',
        matchedHint: hint,
      };
    }
  }

  for (const { re, hint } of PROFANITY_PATTERNS) {
    if (re.test(text)) {
      return {
        allowed: false,
        reasonCode: 'profanity',
        reasonEn: 'Blocked (profanity): Keep SUST campus adda respectful and abuse-free.',
        reasonBn: 'ব্লকড (profanity): শালীন ভাষা ব্যবহার করে সুস্থ ক্যাম্পাস আড্ডা বজায় রাখুন।',
        matchedHint: hint,
      };
    }
  }

  if (!options.allowContacts) {
    for (const { re, hint } of STAGE0_CONTACT_PATTERNS) {
      if (re.test(text)) {
        return {
          allowed: false,
          reasonCode: 'stage0_contact_blocked',
          reasonEn:
            'Blocked (stage0 contact blocked): Phone numbers, links, and handles are blocked before mutual identity reveal.',
          reasonBn:
            'ব্লকড (stage0 contact blocked): মিউচুয়াল আইডেন্টিটি রিভিলের আগে ফোন নম্বর, লিংক বা সোশ্যাল হ্যান্ডেল শেয়ার করা যাবে না।',
          matchedHint: hint,
        };
      }
    }
  }

  return { allowed: true };
}
