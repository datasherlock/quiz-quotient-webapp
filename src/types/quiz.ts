export type SectionSlug =
  | 'sports'
  | 'science'
  | 'politics'
  | 'geography'
  | 'books'
  | 'history'
  | 'general'
  | 'religions';

export type OptionKey = 'a' | 'b' | 'c' | 'd';

export type EditorialFlag =
  | 'typo'
  | 'wrong_answer_key'
  | 'no_valid_option'
  | 'dated_2004'
  | 'ambiguous'
  | 'misplaced_section'
  | 'playful_distractor'
  | 'duplicate';

export type EditorialStatus =
  | 'clean'
  | 'copy_edited'
  | 'flagged_note_only'
  | 'answer_corrected'
  | 'time_capsule'
  | 'needs_author_decision'
  | 'duplicate';

export interface QuestionVersion {
  question: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
}

export interface CoreQuestion {
  id: string;
  section: SectionSlug;
  section_label: string;
  book_number: number;
  section_start_page: number;
  edited: QuestionVersion;
  flags: EditorialFlag[];
  editorial_status: EditorialStatus;
  needs_review: boolean;
  suggested_section: SectionSlug | null;
  duplicate_of: string | null;
  has_diff: boolean;
  has_note: boolean;
}

export interface ArchiveEntry {
  original: QuestionVersion;
  time_capsule_note: string | null;
  note: string;
}

export interface BankMeta {
  title: string;
  author: string;
  location: string;
  compiled_window: string;
  first_published: string;
  audited_date: string;
  total_questions: number;
}

export interface BankCore {
  meta: BankMeta;
  questions: CoreQuestion[];
}

export type BankArchive = Record<string, ArchiveEntry>;

export type SectionGrouping = 'book' | 'cleaned';
export type Edition = 'edited' | 'original';

export type PlayMode =
  | 'daily'
  | 'quick'
  | 'hotseat'
  | 'timecapsule'
  | 'order'
  | 'chapter'
  | 'missed'
  | 'bookmarks';

export interface SessionConfig {
  mode: PlayMode;
  label: string;
  questionIds: string[];
  /** Seed used to deterministically shuffle option order per question. */
  seedKey: string;
  /** Optional YYYY-MM-DD when mode === 'daily'. */
  dailyDate?: string;
  /** True when user is stepping through in printed order. */
  advanceCursor?: boolean;
  /** Optional chapter slug for mode === 'chapter'. */
  chapter?: SectionSlug;
}

export interface QuestionHistory {
  attempts: number;
  correct: number;
  lastPick: OptionKey;
  lastCorrect: boolean;
  lastAt: number;
}

export interface DailyRecord {
  ids: string[];
  results: boolean[];
  completedAt: number | null;
}

export interface Settings {
  version: 1;
  /** undefined = follow OS prefers-color-scheme. */
  darkTheme?: boolean;
  defaultEdition: Edition;
  sectionGrouping: SectionGrouping;
  hotSeatConfirm: boolean;
  hotSeatTimerSec: 0 | 30;
}

export interface PlayerState {
  version: 1;
  history: Record<string, QuestionHistory>;
  bookmarks: string[];
  bookCursor: number;
  daily: Record<string, DailyRecord>;
  roundsCompleted: number;
  hotSeatBest: number;
  stamps: Record<string, number>;
}

export interface StampDefinition {
  id: string;
  title: string;
  description: string;
  tieIn: string;
}

export interface StampStatus extends StampDefinition {
  earned: boolean;
  earnedAt: number | null;
  progressLabel: string;
}

export type AppRoute = 'play' | 'archive' | 'about';

export interface LightboxAsset {
  src: string;
  title: string;
  caption: string;
  alt: string;
}
