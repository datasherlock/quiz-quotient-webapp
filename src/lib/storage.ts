import { OptionKey, PlayerState, Settings } from '../types/quiz';

export const SETTINGS_KEY = 'qq_settings_v1';
export const STATE_KEY = 'qq_state_v1';

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  defaultEdition: 'edited',
  sectionGrouping: 'book',
  hotSeatConfirm: true,
  hotSeatTimerSec: 0,
};

export function createEmptyState(): PlayerState {
  return {
    version: 1,
    history: {},
    bookmarks: [],
    bookCursor: 0,
    daily: {},
    roundsCompleted: 0,
    hotSeatBest: 0,
    stamps: {},
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    return {
      version: 1,
      darkTheme: typeof parsed.darkTheme === 'boolean' ? parsed.darkTheme : undefined,
      defaultEdition: parsed.defaultEdition === 'original' ? 'original' : 'edited',
      sectionGrouping: parsed.sectionGrouping === 'cleaned' ? 'cleaned' : 'book',
      hotSeatConfirm: typeof parsed.hotSeatConfirm === 'boolean' ? parsed.hotSeatConfirm : true,
      hotSeatTimerSec: parsed.hotSeatTimerSec === 30 ? 30 : 0,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): boolean {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function resolveDarkTheme(settings: Settings): boolean {
  if (typeof settings.darkTheme === 'boolean') return settings.darkTheme;
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

export function applyTheme(dark: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#131519' : '#FFFFFF');
}

const VALID_PICK = new Set<OptionKey>(['a', 'b', 'c', 'd']);

export function parsePlayerState(input: unknown): PlayerState | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  if (obj.version !== 1) return null;

  const base = createEmptyState();

  if (obj.history && typeof obj.history === 'object') {
    for (const [id, entry] of Object.entries(obj.history as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const pick = e.lastPick as OptionKey;
      if (
        typeof e.attempts === 'number' &&
        typeof e.correct === 'number' &&
        VALID_PICK.has(pick) &&
        typeof e.lastCorrect === 'boolean' &&
        typeof e.lastAt === 'number'
      ) {
        base.history[id] = {
          attempts: Math.max(0, Math.floor(e.attempts)),
          correct: Math.max(0, Math.floor(e.correct)),
          lastPick: pick,
          lastCorrect: e.lastCorrect,
          lastAt: e.lastAt,
        };
      }
    }
  }

  if (Array.isArray(obj.bookmarks)) {
    base.bookmarks = Array.from(new Set(obj.bookmarks.filter((x): x is string => typeof x === 'string')));
  }
  if (typeof obj.bookCursor === 'number' && Number.isFinite(obj.bookCursor)) {
    base.bookCursor = Math.max(0, Math.floor(obj.bookCursor));
  }
  if (obj.daily && typeof obj.daily === 'object') {
    for (const [day, rec] of Object.entries(obj.daily as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !rec || typeof rec !== 'object') continue;
      const r = rec as Record<string, unknown>;
      if (Array.isArray(r.ids) && Array.isArray(r.results)) {
        base.daily[day] = {
          ids: r.ids.filter((x): x is string => typeof x === 'string'),
          results: r.results.filter((x): x is boolean => typeof x === 'boolean'),
          completedAt: typeof r.completedAt === 'number' ? r.completedAt : null,
        };
      }
    }
  }
  if (typeof obj.roundsCompleted === 'number' && Number.isFinite(obj.roundsCompleted)) {
    base.roundsCompleted = Math.max(0, Math.floor(obj.roundsCompleted));
  }
  if (typeof obj.hotSeatBest === 'number' && Number.isFinite(obj.hotSeatBest)) {
    base.hotSeatBest = Math.max(0, Math.floor(obj.hotSeatBest));
  }
  if (obj.stamps && typeof obj.stamps === 'object') {
    for (const [sid, ts] of Object.entries(obj.stamps as Record<string, unknown>)) {
      if (typeof ts === 'number' && Number.isFinite(ts)) {
        base.stamps[sid] = ts;
      }
    }
  }
  return base;
}

export function loadPlayerState(): PlayerState {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return createEmptyState();
    return parsePlayerState(JSON.parse(raw)) ?? createEmptyState();
  } catch {
    return createEmptyState();
  }
}

export function savePlayerState(state: PlayerState): boolean {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
