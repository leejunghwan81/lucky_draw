export type BackgroundTemplateId =
  | 'christmas-vintage'
  | 'winter-navy'
  | 'royal-burgundy'
  | 'champagne-gold'
  | 'simple-forest';

export interface BackgroundTemplate {
  id: BackgroundTemplateId;
  name: string;
  description: string;
  baseColor: string;
  previewGradient: string;
  imageSrc: string | null;
  vignette: string;
  panelBg: string;
  panelRowBg: string;
}

export const BACKGROUND_TEMPLATES: BackgroundTemplate[] = [
  {
    id: 'christmas-vintage',
    name: '클래식 그린',
    description: '짙은 녹색·하단 트리 일러스트',
    baseColor: '#0B2B1C',
    previewGradient: 'linear-gradient(135deg, #13442C 0%, #092115 100%)',
    imageSrc: '/images/bg-classic-green.jpg',
    vignette:
      'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(10, 42, 26, 0.72) 0%, rgba(10, 42, 26, 0.25) 68%, rgba(5, 22, 14, 0.35) 100%)',
    panelBg: 'linear-gradient(180deg, rgba(13, 48, 32, 0.92) 0%, rgba(9, 34, 22, 0.94) 100%)',
    panelRowBg: 'rgba(8, 34, 22, 0.65)',
  },
  {
    id: 'winter-navy',
    name: '미드나잇 네이비',
    description: '네이비·하단 눈꽃 트리 일러스트',
    baseColor: '#0B1A33',
    previewGradient: 'linear-gradient(135deg, #17345F 0%, #091529 100%)',
    imageSrc: '/images/bg-midnight-navy.jpg',
    vignette:
      'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(11, 26, 51, 0.70) 0%, rgba(11, 26, 51, 0.22) 68%, rgba(5, 12, 26, 0.38) 100%)',
    panelBg: 'linear-gradient(180deg, rgba(14, 32, 61, 0.92) 0%, rgba(9, 21, 42, 0.95) 100%)',
    panelRowBg: 'rgba(7, 17, 36, 0.65)',
  },
  {
    id: 'royal-burgundy',
    name: '로열 버건디',
    description: '와인빛 벨벳·골드 트리 포인트',
    baseColor: '#360B15',
    previewGradient: 'linear-gradient(135deg, #5C1526 0%, #26070F 100%)',
    imageSrc: '/images/bg-burgundy-gala.jpg',
    vignette:
      'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(54, 11, 21, 0.70) 0%, rgba(54, 11, 21, 0.24) 68%, rgba(28, 4, 10, 0.38) 100%)',
    panelBg: 'linear-gradient(180deg, rgba(64, 15, 27, 0.92) 0%, rgba(42, 9, 17, 0.95) 100%)',
    panelRowBg: 'rgba(34, 6, 13, 0.65)',
  },
  {
    id: 'champagne-gold',
    name: '골드 갈라',
    description: '차콜·샴페인 골드 보케 무대',
    baseColor: '#1A1511',
    previewGradient: 'linear-gradient(135deg, #3A2E21 0%, #14100C 100%)',
    imageSrc: '/images/bg-gold-gala.jpg',
    vignette:
      'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(26, 21, 17, 0.72) 0%, rgba(26, 21, 17, 0.24) 68%, rgba(12, 9, 6, 0.40) 100%)',
    panelBg: 'linear-gradient(180deg, rgba(38, 30, 23, 0.92) 0%, rgba(24, 19, 14, 0.95) 100%)',
    panelRowBg: 'rgba(18, 14, 10, 0.68)',
  },
  {
    id: 'simple-forest',
    name: '심플 딥그린',
    description: '일러스트 없는 깔끔한 단색 배경',
    baseColor: '#0B2B1C',
    previewGradient: 'radial-gradient(circle at 50% 35%, #164C32 0%, #092116 100%)',
    imageSrc: null,
    vignette:
      'radial-gradient(ellipse 75% 70% at 50% 30%, rgba(25, 86, 56, 0.48) 0%, rgba(11, 43, 28, 0.15) 60%, rgba(5, 22, 14, 0.55) 100%)',
    panelBg: 'linear-gradient(180deg, rgba(13, 48, 32, 0.94) 0%, rgba(9, 34, 22, 0.96) 100%)',
    panelRowBg: 'rgba(8, 34, 22, 0.65)',
  },
];

export const DEFAULT_BACKGROUND_TEMPLATE: BackgroundTemplateId = 'christmas-vintage';

export function getBackgroundTemplate(id: string | undefined): BackgroundTemplate {
  return (
    BACKGROUND_TEMPLATES.find((t) => t.id === id) ?? BACKGROUND_TEMPLATES[0]
  );
}

export interface WinnerRecord {
  order: number;
  name: string;
  drawnAt: string;
}

export interface RaffleSettings {
  title: string;
  subtitle: string;
  participants: string[];
  backgroundTemplate: BackgroundTemplateId;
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
export const DEFAULT_SUBTITLE = '';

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
    subtitle: DEFAULT_SUBTITLE,
    participants: [...DEFAULT_PARTICIPANTS],
    backgroundTemplate: DEFAULT_BACKGROUND_TEMPLATE,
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

    const subtitle =
      typeof parsed.subtitle === 'string' ? parsed.subtitle.trim() : '';

    const lastWinner =
      winners.length > 0 ? winners[winners.length - 1].name : null;

    const backgroundTemplate = getBackgroundTemplate(
      typeof parsed.backgroundTemplate === 'string'
        ? parsed.backgroundTemplate
        : undefined
    ).id;

    return {
      state: {
        title,
        subtitle,
        participants,
        backgroundTemplate,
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
