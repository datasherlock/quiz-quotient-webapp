#!/usr/bin/env node
/**
 * Merges immutable data/original.json with data/errata.json, verifies all dataset
 * invariants, and emits two minified bundles in src/data/:
 *   - bank-core.json    (playable edited questions + compact metadata)
 *   - bank-archive.json (original 2005 print text + full errata notes, keyed by id)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const original = JSON.parse(readFileSync(join(ROOT, 'data', 'original.json'), 'utf8'));
const errata = JSON.parse(readFileSync(join(ROOT, 'data', 'errata.json'), 'utf8'));

const VALID_SECTIONS = new Set([
  'sports',
  'science',
  'politics',
  'geography',
  'books',
  'history',
  'general',
  'religions',
]);
const VALID_OPTIONS = ['a', 'b', 'c', 'd'];
const VALID_FLAGS = new Set([
  'typo',
  'wrong_answer_key',
  'no_valid_option',
  'dated_2004',
  'ambiguous',
  'misplaced_section',
  'playful_distractor',
  'duplicate',
]);

if (!Array.isArray(original.questions) || original.questions.length !== 1000) {
  throw new Error(`Expected 1000 original questions, got ${original.questions?.length}`);
}

const errataById = errata.patches ?? {};
const seenIds = new Set();
const core = [];
const archive = {};
const errors = [];

for (const row of original.questions) {
  const { id, section, section_label, book_number, section_start_page, original: orig } = row;
  if (typeof id !== 'string' || !id) {
    errors.push('Missing id');
    continue;
  }
  if (seenIds.has(id)) errors.push(`Duplicate id: ${id}`);
  seenIds.add(id);
  if (!VALID_SECTIONS.has(section)) errors.push(`Invalid section on ${id}: ${section}`);
  if (typeof book_number !== 'number' || book_number < 1) errors.push(`Invalid book_number on ${id}`);

  const patch = errataById[id] ?? {};
  const flags = Array.isArray(patch.flags) ? patch.flags : [];
  for (const fl of flags) {
    if (!VALID_FLAGS.has(fl)) errors.push(`Invalid flag ${fl} on ${id}`);
  }

  const edited = {
    question: (patch.question ?? orig.question).trim(),
    options: {
      a: (patch.options?.a ?? orig.options.a).trim(),
      b: (patch.options?.b ?? orig.options.b).trim(),
      c: (patch.options?.c ?? orig.options.c).trim(),
      d: (patch.options?.d ?? orig.options.d).trim(),
    },
    answer: patch.answer ?? orig.answer,
  };

  for (const [label, ver] of [
    ['original', orig],
    ['edited', edited],
  ]) {
    if (!ver.question || !ver.question.trim()) errors.push(`Empty ${label} question on ${id}`);
    if (!VALID_OPTIONS.includes(ver.answer)) errors.push(`Invalid ${label} answer on ${id}: ${ver.answer}`);
    const vals = VALID_OPTIONS.map((k) => (ver.options?.[k] ?? '').trim());
    if (vals.some((v) => !v)) errors.push(`Empty ${label} option on ${id}`);
    const norm = vals.map((v) => v.toLowerCase().replace(/\s+/g, ' '));
    if (new Set(norm).size < 4) errors.push(`Duplicate ${label} options on ${id}: ${vals.join(' | ')}`);
  }

  const suggested_section = patch.suggested_section ?? null;
  if (suggested_section !== null && !VALID_SECTIONS.has(suggested_section)) {
    errors.push(`Invalid suggested_section on ${id}: ${suggested_section}`);
  }

  const duplicate_of = patch.duplicate_of ?? null;
  const needs_review = Boolean(patch.needs_review);
  const editorial_status = patch.editorial_status ?? 'clean';
  const time_capsule_note = patch.time_capsule_note ?? null;
  const note = patch.note ?? '';

  core.push({
    id,
    section,
    section_label,
    book_number,
    section_start_page,
    edited,
    flags,
    editorial_status,
    needs_review,
    suggested_section,
    duplicate_of,
    has_diff:
      orig.question !== edited.question ||
      orig.answer !== edited.answer ||
      VALID_OPTIONS.some((k) => orig.options[k] !== edited.options[k]),
    has_note: Boolean(note || time_capsule_note),
  });

  archive[id] = {
    original: orig,
    time_capsule_note,
    note,
  };
}

// Verify all errata IDs and duplicate_of references exist
for (const pid of Object.keys(errataById)) {
  if (!seenIds.has(pid)) errors.push(`Errata patch for unknown id: ${pid}`);
}
for (const item of core) {
  if (item.duplicate_of && !seenIds.has(item.duplicate_of)) {
    errors.push(`Invalid duplicate_of on ${item.id}: ${item.duplicate_of}`);
  }
}

if (errors.length > 0) {
  console.error(`build-bank: ${errors.length} validation error(s):`);
  for (const e of errors.slice(0, 30)) console.error(`  - ${e}`);
  process.exit(1);
}

const outDir = join(ROOT, 'src', 'data');
mkdirSync(outDir, { recursive: true });
const coreJson = JSON.stringify({ meta: original.meta, questions: core });
const archiveJson = JSON.stringify(archive);
writeFileSync(join(outDir, 'bank-core.json'), coreJson, 'utf8');
writeFileSync(join(outDir, 'bank-archive.json'), archiveJson, 'utf8');

const playable = core.filter((q) => !q.duplicate_of && !q.needs_review).length;
const unique = core.filter((q) => !q.duplicate_of).length;
console.log(
  `build-bank: ok. ${core.length} total, ${unique} unique, ${playable} verified playable ` +
    `(core ${(coreJson.length / 1024).toFixed(1)} KB, archive ${(archiveJson.length / 1024).toFixed(1)} KB).`
);
