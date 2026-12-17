import { EditorialFlag, OptionKey, SectionSlug } from '../types/quiz';

export interface SectionInfo {
  index: number;
  slug: SectionSlug;
  label: string;
  shortLabel: string;
  startPage: number;
  printedCount: number;
}

export const SECTIONS: readonly SectionInfo[] = [
  { index: 1, slug: 'sports', label: 'Sports', shortLabel: 'Sports', startPage: 1, printedCount: 100 },
  {
    index: 2,
    slug: 'science',
    label: 'Astronomy, science & technology',
    shortLabel: 'Science',
    startPage: 17,
    printedCount: 260,
  },
  {
    index: 3,
    slug: 'politics',
    label: 'Politics, economics & countries',
    shortLabel: 'Politics',
    startPage: 55,
    printedCount: 100,
  },
  { index: 4, slug: 'geography', label: 'Geography', shortLabel: 'Geography', startPage: 70, printedCount: 115 },
  {
    index: 5,
    slug: 'books',
    label: 'Books, cinema & cartoons',
    shortLabel: 'Books',
    startPage: 87,
    printedCount: 65,
  },
  { index: 6, slug: 'history', label: 'History & mythology', shortLabel: 'History', startPage: 97, printedCount: 210 },
  { index: 7, slug: 'general', label: 'General', shortLabel: 'General', startPage: 130, printedCount: 80 },
  {
    index: 8,
    slug: 'religions',
    label: 'Religions & communities',
    shortLabel: 'Religions',
    startPage: 142,
    printedCount: 70,
  },
] as const;

export const SECTION_BY_SLUG: Record<SectionSlug, SectionInfo> = SECTIONS.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<SectionSlug, SectionInfo>
);

export const OPTION_KEYS: readonly OptionKey[] = ['a', 'b', 'c', 'd'] as const;
export const DISPLAY_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const FLAG_LABELS: Record<EditorialFlag, string> = {
  typo: 'Copy-edited',
  wrong_answer_key: 'Answer key corrected',
  no_valid_option: 'No valid option',
  dated_2004: 'Time capsule (2004)',
  ambiguous: 'Ambiguous',
  misplaced_section: 'Misplaced chapter',
  playful_distractor: 'Playful distractor',
  duplicate: 'Duplicate',
};

export const HOT_SEAT_TOTAL = 15;
export const HOT_SEAT_CHECKPOINTS = [5, 10] as const;
