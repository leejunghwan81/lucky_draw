export interface WinnerRecord {
  order: number;
  name: string;
  drawnAt: string;
}

export interface RaffleSettings {
  title: string;
  participants: string[];
  manualStop: boolean;
  confettiEnabled: boolean;
  soundEnabled: boolean;
}

export interface RaffleState extends RaffleSettings {
  winners: WinnerRecord[];
  lastWinner: string | null;
}

export const STORAGE_KEY = 'christmas_raffle_state_v1';
export const DEFAULT_TITLE = '크리스마스 행운 추첨';

export const DEFAULT_PARTICIPANTS: string[] = [
  '김민준',
  '이서연',
  '박도윤',
  '최지우',
  '정하준',
  '강서현',
  '조시우',
  '윤지민',
  '장주원',
  '임하은',
  '한지호',
  '오수아',
  '서준서',
  '신채원',
  '권예준',
  '황다은',
  '안건우',
  '송지아',
  '전유준',
  '홍수빈',
];

export function createDefaultState(): RaffleState {
  return {
    title: DEFAULT_TITLE,
    participants: [...DEFAULT_PARTICIPANTS],
    manualStop: false,
    confettiEnabled: true,
    soundEnabled: true,
    winners: [],
    lastWinner: null,
  };
}

/**
 * Removes invisible formatting / special whitespace characters commonly pasted
 * from Excel, Google Sheets, Notion, or web pages, and trims normal whitespace.
 */
function normalizeName(raw: string): string {
  return raw
    // Zero-width & BOM & word joiner characters: strip completely
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u180E]/g, '')
    // Korean Hangul fillers & special space separators: convert to regular space
    .replace(/[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\u115F\u1160\u3164\uFFA0]/g, ' ')
    // Collapse repeated internal spaces and trim outer edges
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParsedParticipantsResult {
  names: string[];
  duplicates: string[];
}

/**
 * Parses a raw string containing names separated by newlines, commas, or tabs.
 * Cleans empty lines, whitespace-only rows, and invisible characters.
 */
export function parseParticipants(raw: string): ParsedParticipantsResult {
  const tokens = raw.split(/[\r\n,\t]+/);
  const names: string[] = [];
  const seen = new Set<string>();
  const duplicateSet = new Set<string>();

  for (const token of tokens) {
    const cleaned = normalizeName(token);
    if (!cleaned) continue;
    if (seen.has(cleaned)) {
      duplicateSet.add(cleaned);
    } else {
      seen.add(cleaned);
    }
    names.push(cleaned);
  }

  return {
    names,
    duplicates: Array.from(duplicateSet),
  };
}

/**
 * Checks whether two cleaned participant lists are substantively identical.
 * If true, existing winner records can be preserved when saving settings.
 */
export function areParticipantListsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Unbiased cryptographically secure random integer in [0, maxExclusive).
 * Uses Web Crypto API getRandomValues() with rejection sampling to eliminate modulo bias.
 */
export function getSecureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error('maxExclusive must be a positive integer');
  }
  if (maxExclusive === 1) return 0;

  const MAX_UINT32 = 0x100000000; // 2^32
  const limit = Math.floor(MAX_UINT32 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);

  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    while (true) {
      window.crypto.getRandomValues(buffer);
      const value = buffer[0];
      if (value < limit) {
        return value % maxExclusive;
      }
    }
  }

  // Fallback only for non-browser safety (never used during actual client draws)
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Shuffles an array using Fisher-Yates with unbiased Web Crypto randomness.
 */
export function secureShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function getRemainingParticipants(
  participants: string[],
  winners: WinnerRecord[]
): string[] {
  const wonSet = new Set(winners.map((w) => w.name));
  return participants.filter((name) => !wonSet.has(name));
}

export function loadRaffleState(): {
  state: RaffleState;
  storageFailed: boolean;
} {
  if (typeof window === 'undefined') {
    return { state: createDefaultState(), storageFailed: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createDefaultState(), storageFailed: false };
    }
    const parsed = JSON.parse(raw) as Partial<RaffleState>;
    const rawParticipants = Array.isArray(parsed.participants)
      ? parsed.participants.map((p) => normalizeName(String(p))).filter(Boolean)
      : [...DEFAULT_PARTICIPANTS];

    const uniqueParticipants: string[] = [];
    const seen = new Set<string>();
    for (const p of rawParticipants) {
      if (!seen.has(p)) {
        seen.add(p);
        uniqueParticipants.push(p);
      }
    }

    const participants =
      uniqueParticipants.length > 0
        ? uniqueParticipants
        : [...DEFAULT_PARTICIPANTS];
    const participantSet = new Set(participants);

    const winners: WinnerRecord[] = [];
    const seenWinners = new Set<string>();
    if (Array.isArray(parsed.winners)) {
      for (const item of parsed.winners) {
        if (
          item &&
          typeof item.name === 'string' &&
          participantSet.has(item.name) &&
          !seenWinners.has(item.name)
        ) {
          seenWinners.add(item.name);
          winners.push({
            order: winners.length + 1,
            name: item.name,
            drawnAt:
              typeof item.drawnAt === 'string'
                ? item.drawnAt
                : new Date().toISOString(),
          });
        }
      }
    }

    const title =
      typeof parsed.title === 'string' && parsed.title.trim().length > 0
        ? parsed.title.trim()
        : DEFAULT_TITLE;

    const lastWinner =
      winners.length > 0 ? winners[winners.length - 1].name : null;

    return {
      state: {
        title,
        participants,
        manualStop: Boolean(parsed.manualStop),
        confettiEnabled:
          typeof parsed.confettiEnabled === 'boolean'
            ? parsed.confettiEnabled
            : true,
        soundEnabled:
          typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        winners,
        lastWinner,
      },
      storageFailed: false,
    };
  } catch {
    return { state: createDefaultState(), storageFailed: true };
  }
}

export function saveRaffleState(state: RaffleState): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
