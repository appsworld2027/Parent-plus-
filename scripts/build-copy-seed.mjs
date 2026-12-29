#!/usr/bin/env node
// Writes public/admin/copy-seed.json: every line of app wording with where it appears, its limit and its placeholders. The Admin page adds
// new and changed lines from it to the database and never overwrites a founder's wording. Run after changing src/library/data; it writes the words of the first download too (first-words.mjs).
// `version` goes up by one whenever a line differs from the file as it was, so an older page never brings old words back.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFirstWords } from './first-words.mjs';

// How many characters fit the screen: the one set used by the Admin page, the database and scripts/check-library.mjs.
export const LIMITS = { 'page.headline': 50, 'page.about': 120, 'roadmap.title': 30, 'poster.headline': 44, tone: 80 };
const SLOT = { 'page.headline': 'Page headline', 'page.about': 'About the classes', 'roadmap.title': 'Roadmap title', 'poster.headline': 'Poster headline' };
const TONE_LABEL = { 'today.greeting': 'Greeting on Today', 'today.status.classes': 'When classes are ready', 'today.status.students': 'When only students are added', 'today.status.course': 'When a course is chosen',
  'today.status.setup': 'Before anything is set up', 'roadmap.ready': 'When week 1 is ready', 'rhythm.title': 'Teaching rhythm', 'day.empty': 'A day with no class', 'build.title': 'While the space is being built',
  'class.done.greeting': 'After a class: greeting', 'class.done.title': 'After a class: headline', 'feedback.nudge': 'Asking for feedback', 'feedback.sent': 'After feedback is sent', 'back.recent.title': 'Back after a short break', 'back.long.title': 'Back after a long break' };
export const LANE_FILES = ['shell', 'look', 'week', 'invited', 'today', 'classes', 'students', 'identity', 'growth', 'parent', 'more-a', 'more-b', 'outbox', 'help', 'record', 'check', 'review', 'picture', 'history'];
const varsOf = (list) => [...new Set(list.flatMap((t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))];

/** @param {string} dir @param {string} before the file as it is now, or '' */
export function buildSeed(dir, before = '') {
  const json = (p) => JSON.parse(readFileSync(join(dir, p), 'utf8')); const rows = []; const places = json('places.json');
  const add = (id, place, label, vars, max, options) => rows.push({ id, place, label, vars, max, options, sort: rows.length });
  for (const f of readdirSync(join(dir, 'copy/themes')).sort()) for (const [theme, byTone] of Object.entries(json(`copy/themes/${f}`)))
    for (const [tone, slots] of Object.entries(byTone)) for (const [slot, options] of Object.entries(slots)) add(`theme|${slot}|${theme}|${tone}`, theme, SLOT[slot], ['name', 'subject'], LIMITS[slot], options);
  for (const [slot, byTone] of Object.entries(json('copy/tones.en.json'))) { const vars = [...new Set(['name', ...varsOf(Object.values(byTone).flat())])];
    for (const [tone, options] of Object.entries(byTone)) add(`tone|${slot}|${tone}`, 'Greetings and messages', TONE_LABEL[slot] ?? slot, vars, LIMITS.tone, options); }
  // A line of placeholders and signs only ("{one} · {two}") is a frame, not wording: the database refuses it (library_text_problem), so the Admin page does not offer it.
  const appLine = (key, text) => { if (!/[\p{L}\p{N}]/u.test(text.replace(/\{[^{}]*\}/g, ''))) return; const screen = key.split('.')[0];
    add(`app|${key}`, screen === 'common' ? 'Used in several places' : places[screen] ?? screen, '', varsOf([text]), Math.min(400, Math.max(20, Math.ceil(text.length * 1.4 / 10) * 10)), [text]); };
  for (const [key, text] of Object.entries(json('copy/app.en.json'))) appLine(key, text);
  // One file per lane. Each lane's lines have their own block of sort numbers, so a new line in one lane never changes another lane's lines here.
  LANE_FILES.forEach((lane, i) => Object.entries(json(`copy/lanes/${lane}.en.json`)).forEach(([key, text], n) => { const had = rows.length; appLine(key, text); if (rows.length > had) rows[had].sort = 10000 * (i + 1) + n; }));
  const look = json('look.json'); const pics = json('media.json'); const at = (id) => pics.find((p) => p.id === id)?.files[0].path; const subjects = [...new Set(look.themes.map((t) => t.subject))];
  const preview = { themes: look.themes, accents: Object.fromEntries(subjects.map((s) => [s, look.palettes.find((p) => p.subject === s && p.default)])), bands: look.roadmapBand,
    people: Object.fromEntries(subjects.map((s) => [s, at(`character/${s}-female`)])), weeks: Object.fromEntries(subjects.map((s) => [s, at(`week/${s}-1`)])) };
  const was = before ? JSON.parse(before) : null, version = !was ? 1 : JSON.stringify(was.lines) === JSON.stringify(rows) ? was.version ?? 1 : (was.version ?? 0) + 1;
  return `${JSON.stringify({ version, preview, lines: rows }).replace(/\},\{"id":"(app|tone|theme)\|/g, '},\n{"id":"$1|')}\n`;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = 'public/admin/copy-seed.json', out = buildSeed('src/library/data', existsSync(file) ? readFileSync(file, 'utf8') : ''); writeFileSync(file, out); console.log(`${JSON.parse(out).lines.length} lines`); writeFirstWords('.');
}
