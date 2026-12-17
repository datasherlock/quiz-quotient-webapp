import { BankArchive, BankCore, CoreQuestion, SectionGrouping, SectionSlug } from '../types/quiz';

let corePromise: Promise<BankCore> | null = null;
let archivePromise: Promise<BankArchive> | null = null;

export function loadBankCore(): Promise<BankCore> {
  if (!corePromise) {
    corePromise = import('../data/bank-core.json').then((mod) => mod.default as BankCore);
  }
  return corePromise;
}

export function loadBankArchive(): Promise<BankArchive> {
  if (!archivePromise) {
    archivePromise = import('../data/bank-archive.json').then((mod) => mod.default as BankArchive);
  }
  return archivePromise;
}

export function effectiveSection(question: CoreQuestion, grouping: SectionGrouping): SectionSlug {
  return grouping === 'cleaned' && question.suggested_section ? question.suggested_section : question.section;
}

export function getUniquePool(questions: readonly CoreQuestion[]): CoreQuestion[] {
  return questions.filter((q) => q.duplicate_of === null);
}

/** Verified playable pool: excludes duplicate secondaries and unresolved author-review rows. */
export function getPlayablePool(questions: readonly CoreQuestion[]): CoreQuestion[] {
  return questions.filter((q) => q.duplicate_of === null && !q.needs_review);
}

export function hasFlag(question: CoreQuestion, flag: CoreQuestion['flags'][number]): boolean {
  return question.flags.includes(flag);
}
