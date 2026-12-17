#!/usr/bin/env node
// Lists class names used in the source that have no rule in the built stylesheet ("dead classes").
//
//   node scripts/check-classes.mjs                         check src/**/*.tsx and index.html
//   node scripts/check-classes.mjs --only src/components/ui   check only files under a path prefix
//                                                          (repeat --only for several prefixes)
//   node scripts/check-classes.mjs --css <dir>             read the CSS from another directory
//
// Run it after `vite build`. Exit code: 0 clean, 1 dead classes found, 2 could not run.
//
// How it decides: it reads every string literal in the source, splits it on whitespace, and keeps
// the tokens that look like Tailwind utilities (a known variant such as `hover:` or `lg:`, or a
// known utility prefix such as `bg-` or `px-`). A kept token must match a class selector in the
// built CSS. Add literals that only look like classes to IGNORE below.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();

/** String literals that look like utilities but are not class names (CSS values, ids). */
const IGNORE = new Set([
  'space-between',
  'space-around',
  'space-evenly',
  'flex-start',
  'flex-end',
  'border-box',
  'content-box',
  'ease-in-out',
  'text-top',
  'text-bottom',
  'table-cell',
  'inline-block',
  'inline-flex',
  'row-reverse',
  'column-reverse',
  'break-word',
  'break-all',
  'no-referrer',
  'no-store',
  'no-cache',
]);

/** Marker classes that never produce CSS by themselves. */
const MARKERS = /^(group|peer)(\/[\w-]+)?$/;

const SCREENS = ['sm', 'tablet', 'md', 'lg', 'xl', '2xl'];
const STATIC_VARIANTS = new Set([
  ...SCREENS,
  ...SCREENS.map((name) => `max-${name}`),
  'coarse', 'fine', 'dark', 'hover', 'focus', 'focus-visible', 'focus-within', 'active', 'visited',
  'disabled', 'enabled', 'checked', 'indeterminate', 'default', 'required', 'valid', 'invalid',
  'in-range', 'out-of-range', 'placeholder-shown', 'autofill', 'read-only', 'target', 'open',
  'first', 'last', 'only', 'odd', 'even', 'first-of-type', 'last-of-type', 'only-of-type', 'empty',
  'before', 'after', 'placeholder', 'file', 'marker', 'selection', 'first-line', 'first-letter',
  'backdrop', 'motion-safe', 'motion-reduce', 'contrast-more', 'contrast-less', 'print',
  'portrait', 'landscape', 'ltr', 'rtl', 'forced-colors', '*',
]);
const VARIANT_PATTERN =
  /^(?:(?:group|peer)(?:-[\w-]+|-\[.+\])?(?:\/[\w-]+)?|(?:aria|data|supports|has|min|max|not)-(?:[\w-]+|\[.+\])|\[.+\])$/;

const UTILITY_PREFIXES = new Set([
  'accent', 'align', 'animate', 'appearance', 'aspect', 'auto', 'backdrop', 'basis', 'bg', 'blur',
  'border', 'bottom', 'box', 'break', 'brightness', 'caption', 'caret', 'clear', 'col', 'columns',
  'content', 'contrast', 'cursor', 'decoration', 'delay', 'divide', 'drop', 'duration', 'ease',
  'end', 'fill', 'flex', 'float', 'font', 'forced', 'from', 'gap', 'grayscale', 'grid', 'grow',
  'h', 'hue', 'hyphens', 'indent', 'inset', 'invert', 'isolation', 'items', 'justify', 'leading',
  'left', 'line', 'list', 'm', 'max', 'mb', 'me', 'min', 'mix', 'ml', 'mr', 'ms', 'mt', 'mx',
  'my', 'object', 'opacity', 'order', 'origin', 'outline', 'overflow', 'overscroll', 'p', 'pb',
  'pe', 'pl', 'place', 'pointer', 'pr', 'ps', 'pt', 'px', 'py', 'resize', 'right', 'ring',
  'rotate', 'rounded', 'row', 'saturate', 'scale', 'scroll', 'select', 'self', 'sepia', 'shadow',
  'shrink', 'size', 'skew', 'snap', 'space', 'sr', 'start', 'stroke', 'table', 'text', 'to',
  'top', 'touch', 'tracking', 'transition', 'translate', 'underline', 'via', 'w', 'whitespace',
  'will', 'z', 'no', 'not',
  // tailwindcss-animate names; the plugin is not installed, so these are dead unless defined.
  'fade', 'zoom', 'slide', 'spin',
]);

// ---------------------------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------------------------

const args = process.argv.slice(2);
const only = [];
let cssDir = join(ROOT, 'dist', 'assets');
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--only' && args[i + 1]) {
    only.push(args[i + 1].replace(/^\.\//, '').split(sep).join('/'));
    i += 1;
  } else if (args[i] === '--css' && args[i + 1]) {
    cssDir = join(ROOT, args[i + 1]);
    i += 1;
  } else if (args[i] === '--help' || args[i] === '-h') {
    console.log('Usage: node scripts/check-classes.mjs [--only <path-prefix>]... [--css <dir>]');
    process.exit(0);
  } else {
    console.error(`Unknown argument: ${args[i]}`);
    process.exit(2);
  }
}

// ---------------------------------------------------------------------------------------------
// Built CSS -> set of class names
// ---------------------------------------------------------------------------------------------

function unescapeCss(name) {
  return name.replace(/\\([0-9a-fA-F]{1,6})[ \t\n]?|\\(.)/gs, (_, hex, char) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : char
  );
}

function readCssClasses(dir) {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((file) => file.endsWith('.css'));
  if (files.length === 0) return null;
  const classes = new Set();
  const selector = /\.((?:\\[0-9a-fA-F]{1,6}[ \t\n]?|\\.|[\w-])+)/gs;
  for (const file of files) {
    const css = readFileSync(join(dir, file), 'utf8');
    for (const match of css.matchAll(selector)) classes.add(unescapeCss(match[1]));
  }
  return classes;
}

// ---------------------------------------------------------------------------------------------
// Source -> string literals
// ---------------------------------------------------------------------------------------------

/** Marks a `${...}` hole in a template literal; tokens touching it are partial and are skipped. */
const HOLE = '\u0000';

/**
 * A small lexer: returns the contents of every '…', "…" and `…` literal with its line number.
 * It skips comments and follows nesting inside `${…}`. A quote with no closing quote on the same
 * line (an apostrophe in JSX text) is not a string and is skipped.
 */
function stringLiterals(source) {
  const out = [];
  const length = source.length;
  let line = 1;
  let i = 0;

  function readTemplate(start) {
    // `start` is the index after the opening backtick. Returns the index after the closing one.
    let text = '';
    const startLine = line;
    let j = start;
    while (j < length) {
      const ch = source[j];
      if (ch === '\\') {
        text += source[j + 1] ?? '';
        j += 2;
        continue;
      }
      if (ch === '`') {
        out.push({ text, line: startLine });
        return j + 1;
      }
      if (ch === '$' && source[j + 1] === '{') {
        text += HOLE;
        j = readCode(j + 2, true);
        continue;
      }
      if (ch === '\n') line += 1;
      text += ch;
      j += 1;
    }
    return j;
  }

  function readCode(start, untilBrace) {
    // Scans code from `start`. With `untilBrace`, stops after the `}` that closes a `${`.
    let depth = 0;
    let j = start;
    while (j < length) {
      const ch = source[j];
      if (ch === '\n') {
        line += 1;
        j += 1;
      } else if (ch === '/' && source[j + 1] === '/') {
        while (j < length && source[j] !== '\n') j += 1;
      } else if (ch === '/' && source[j + 1] === '*') {
        const end = source.indexOf('*/', j + 2);
        const stop = end === -1 ? length : end + 2;
        for (let k = j; k < stop; k += 1) if (source[k] === '\n') line += 1;
        j = stop;
      } else if (ch === '`') {
        j = readTemplate(j + 1);
      } else if (ch === '"' || ch === "'") {
        let k = j + 1;
        let text = '';
        let closed = false;
        while (k < length && source[k] !== '\n') {
          if (source[k] === '\\') {
            text += source[k + 1] ?? '';
            k += 2;
          } else if (source[k] === ch) {
            closed = true;
            break;
          } else {
            text += source[k];
            k += 1;
          }
        }
        if (closed) {
          out.push({ text, line });
          j = k + 1;
        } else {
          j += 1;
        }
      } else if (untilBrace && ch === '{') {
        depth += 1;
        j += 1;
      } else if (untilBrace && ch === '}') {
        if (depth === 0) return j + 1;
        depth -= 1;
        j += 1;
      } else {
        j += 1;
      }
    }
    return j;
  }

  i = readCode(i, false);
  return out;
}

/** class="…" attribute values of an HTML file. */
function htmlClassAttributes(source) {
  const out = [];
  const attribute = /\bclass\s*=\s*"([^"]*)"/g;
  for (const match of source.matchAll(attribute)) {
    const line = source.slice(0, match.index).split('\n').length;
    out.push({ text: match[1], line });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Token -> does it look like a Tailwind utility?
// ---------------------------------------------------------------------------------------------

/** Splits `a:b:utility` on colons that are not inside [...] or (...). */
function splitVariants(token) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of token) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ':' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

const isVariant = (part) => STATIC_VARIANTS.has(part) || VARIANT_PATTERN.test(part);

const UTILITY_SHAPE = /^!?-?[a-z][a-z0-9]*(?:-(?:[a-z0-9.]+|\[[^\s]+\]))+(?:\/(?:[a-z0-9.]+|\[[^\s]+\]))?$/;
const VARIANT_UTILITY_SHAPE = /^!?-?[a-z][a-z0-9]*(?:-(?:[a-z0-9.]+|\[[^\s]+\]))*(?:\/(?:[a-z0-9.]+|\[[^\s]+\]))?$/;

function looksLikeUtility(token) {
  if (token.includes(HOLE) || IGNORE.has(token) || MARKERS.test(token)) return false;
  if (token.length < 3 || token.length > 200) return false;
  if (token.includes('://') || token.endsWith('-') || token.endsWith(':')) return false;

  const parts = splitVariants(token);
  const utility = parts[parts.length - 1];
  const variants = parts.slice(0, -1);

  if (variants.length > 0) {
    // A known variant in front is a strong signal on its own.
    if (!variants.every(isVariant)) return false;
    return MARKERS.test(utility) ? false : VARIANT_UTILITY_SHAPE.test(utility) || /^\[.+\]$/.test(utility);
  }
  if (!UTILITY_SHAPE.test(utility)) return false;
  const prefix = utility.replace(/^!?-?/, '').split('-')[0];
  return UTILITY_PREFIXES.has(prefix);
}

// ---------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (path.endsWith('.tsx')) files.push(path);
  }
  return files;
}

const cssClasses = readCssClasses(cssDir);
if (!cssClasses) {
  console.error(`check-classes: no built CSS in ${relative(ROOT, cssDir) || cssDir}. Run the build first.`);
  process.exit(2);
}

const sources = walk(join(ROOT, 'src')).map((path) => ({ path, html: false }));
const indexHtml = join(ROOT, 'index.html');
if (existsSync(indexHtml)) sources.push({ path: indexHtml, html: true });

const selected = sources
  .map((source) => ({ ...source, name: relative(ROOT, source.path).split(sep).join('/') }))
  .filter((source) => only.length === 0 || only.some((prefix) => source.name.startsWith(prefix)))
  .sort((a, b) => a.name.localeCompare(b.name));

if (selected.length === 0) {
  console.error(`check-classes: no source files match ${only.join(', ')}.`);
  process.exit(2);
}

let deadUses = 0;
const deadNames = new Set();
const report = [];

for (const source of selected) {
  const text = readFileSync(source.path, 'utf8');
  const literals = source.html ? htmlClassAttributes(text) : stringLiterals(text);
  const dead = new Map();
  for (const literal of literals) {
    for (const token of literal.text.split(/\s+/)) {
      if (!token || !looksLikeUtility(token) || cssClasses.has(token)) continue;
      const entry = dead.get(token) ?? { count: 0, line: literal.line };
      entry.count += 1;
      dead.set(token, entry);
    }
  }
  if (dead.size === 0) continue;
  const items = [...dead.entries()].sort((a, b) => a[1].line - b[1].line);
  report.push(`${source.name}`);
  for (const [token, entry] of items) {
    report.push(`  ${String(entry.line).padStart(5)}  ${token}${entry.count > 1 ? `  (${entry.count} uses)` : ''}`);
    deadUses += entry.count;
    deadNames.add(token);
  }
}

if (deadNames.size === 0) {
  console.log(`check-classes: ok. ${selected.length} files, every class has a rule in the built CSS.`);
  process.exit(0);
}

console.log(report.join('\n'));
console.log(
  `check-classes: ${deadNames.size} class names with no CSS rule, ${deadUses} uses, in ${
    report.filter((row) => !row.startsWith(' ')).length
  } of ${selected.length} files.`
);
process.exit(1);
