// Lane RULE: numbers by hand (V6-R-28, 29), fixed choices (04, 05, 10), names in group messages (26), assistant words (27), stage order (15).
import { it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null })); vi.mock('../../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
import { weekFacts } from '../../../src/v6/growth/schedule';
import { whatIf } from '../../../src/v6/growth/slide';
import { parseWeek, DAYS } from '../../../src/v6/week/week';
import { planWeekdays } from '../../../src/classes/repeat';
import { childNamed } from '../../../src/v6/classes/model';
import { compose, emptyForm, tidy, whichOf, repeated, namesFrom } from '../../../src/v6/students/model';
import { approvalProblem } from '../../../src/voice/service';
import { stageOf } from '../../../src/v6/today/stage';
import { createLibrary, LOOK, PICTURES, SPECIALISATIONS } from '../../../src/library';
import { V6_OTHER_SUBJECTS, v6Home } from '../../../src/onboarding/v6Subjects';
import { appendFileSync, writeFileSync } from 'node:fs'; const LOG = '/tmp/claude-0/s/088294314898/scratchpad/rule/model.txt'; writeFileSync(LOG, '');
const out = (...a: unknown[]) => appendFileSync(LOG, a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
const now = new Date('2026-12-23T03:00:00Z'), tz = 'Asia/Kolkata';
const real = (text: string) => { const w = parseWeek(text), rows: any[] = [], names = [...new Set(w.map(s => s.name))]; let n = 0;
  for (const s of w) { const p = planWeekdays({ batch: s.name, days: [(DAYS.indexOf(s.day) + 1) % 7], from: '2026-12-23', until: '2027-02-16', startTime: s.start, endTime: s.end, room: '' }, { timezone: tz, existing: [], newId: () => String(++n) }); if (p.ok) for (const i of p.items) rows.push({ id: i.draft.id, batch_id: s.name, starts_at: new Date(`${i.date}T${i.startTime}:00+05:30`).toISOString(), ends_at: new Date(`${i.date}T${i.endTime}:00+05:30`).toISOString(), status: 'scheduled' }); }
  return { batches: names.map(x => ({ id: x, name: x })), sessions: rows, perWeek: w.length }; };
it('numbers', () => {
  for (const t of ['Mon 4pm A', 'Mon Wed Fri 4pm A, Mon Wed Fri 5pm B, Mon Wed Fri 6pm C', 'Tue Thu 4:00-4:45pm A', 'Sat Sun 9am A, Sat 11am B', 'Fri 5pm A', 'Mon Tue Wed Thu Fri Sat Sun 7am A', 'Tue 4-5:30pm A']) { const r = real(t), f = weekFacts(r, now, tz); out(t, '| hand', r.perWeek, 'a week', (r.perWeek * 52 / 12).toFixed(2), 'a month', r.perWeek * 52, 'hours', '| app', f); }
  const r = real('Mon Wed Fri 4pm A'); const late = weekFacts({ ...r, sessions: r.sessions.map((s, i) => i < 4 ? { ...s, status: 'cancelled' } : s) }, now, tz); out('first four cancelled', late);
  out('sim', whatIf(3, 12, 1500), whatIf(0, 12, 1500), whatIf(1, 30, 5000)); });
it('names', () => { const kids = ['Om Kapoor', 'Mira Shah', 'Jo', 'Vi Rao', 'S. Anand', 'Anne-Marie', 'Dr. Tara Iyer'].map(name => ({ name }));
  for (const t of ['Om did a super drawing', 'om was great', 'Vi was great', 'Jo was great', 'Mira was great', 'Mira’s work', 'Anand was great', 'Tara was great', 'Shah was great', 'Anne was great', 'm i r a', 'Meera was great', 'No class tomorrow', 'Great work kabir today', 'M\u200bira was great']) out('broadcast', t, '=>', childNamed(t, kids));
  const all = kids.map((k, i) => ({ id: String(i), name: k.name })); for (const t of ['Om did a super drawing', 'om was great', 'Anand was great', 'Tara was great', 'Anne was great', 'M\u200bira was great', 'Great work meera today']) out('feedback group', t, '=>', approvalProblem([{ id: 'x', studentId: null, text: t, scope: 'batch', decision: 'approve' }] as never, all));
  out(repeated(['Aarav', 'aarav '], []), namesFrom('1. Aarav\n2) Mira\n- Kabir\n\n  Aarav ')); });
it('assistant', () => { const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing & Art' }), t = lib.text; out(tidy('  he is  good at lines  ')); out(tidy('😀')); 
  out(compose({ ...emptyForm(), topic: '', home: '', next: '' } as never, { topic: 'Shapes to characters', home: 'Draw one' }, null, t)); out(compose(emptyForm(), { topic: 'Shapes to characters', home: 'Draw one circle.' }, null, t)); out(compose({ ...emptyForm(), conf: 'Steady' } as never, { topic: '', home: '' }, 'Mira Shah', t));
  out(whichOf('Mira did well', [{ id: '1', name: 'Mira Shah' }, { id: '2', name: 'Mira Sen' }, { id: '3', name: 'Om' }])); });
it('looks', () => { for (const s of ['drawing', 'phonetics', 'gymnastics', 'football']) for (const g of ['F', 'M', undefined]) { const l = createLibrary({ subject: s, subjectName: s }); if (g === 'F') out(s, l.look.theme.id, l.look.palette.id, l.look.avatar); out('  ', g ?? '-', l.character(g)?.id ?? 'none'); }
  out('other', V6_OTHER_SUBJECTS.map(x => `${x.label}>${v6Home([x.code])}:${createLibrary({ subject: x.code, lookSubject: x.home, subjectName: x.label }).character('F')?.id ?? 'none'}`).join(', '));
  out('bad ids', (() => { const l = createLibrary({ subject: 'drawing', subjectName: '', saved: { theme: 'football.floodlight', palette: '#ff0000', avatar: 'zz', tone: 'rude', font: 'comic', textSize: 'XXL' } as never }).look; return [l.theme.id, l.palette.id, l.avatar, l.tone, l.font.id, l.textScale]; })());
  out('spec', SPECIALISATIONS.map(s => `${s.id}/${s.subject}/${s.theme}`).join(' ')); });
it('stages', () => { const f = { signedIn: true, setupFinished: true, classRunning: false, classEnded: false, daysAway: null, updatesWaiting: 0, hasClasses: true, hasStudents: true, hasCourse: true };
  const c: [string, object][] = [['all', {}], ['out', { signedIn: false }], ['setup', { setupFinished: false, classRunning: true }], ['run+away40+upd', { classRunning: true, daysAway: 40, updatesWaiting: 2 }], ['ended+upd', { classEnded: true, updatesWaiting: 2 }], ['40+upd', { daysAway: 40, updatesWaiting: 1 }], ['7', { daysAway: 7 }], ['6', { daysAway: 6 }], ['29', { daysAway: 29 }], ['30', { daysAway: 30 }], ['upd', { updatesWaiting: 1 }], ['kids only', { hasClasses: false }], ['kids+course no class', { hasClasses: false, hasCourse: true }], ['classes', { hasStudents: false, hasCourse: false }], ['cl+course', { hasStudents: false }], ['cl+kids', { hasCourse: false }], ['nothing', { hasClasses: false, hasStudents: false, hasCourse: false }]];
  out(c.map(([n, o]) => `${n}:${stageOf({ ...f, ...o } as never)}`).join(' ')); });
import { loadPack } from '../../../src/curriculum';
import { classRows } from '../../../src/v6/week/week';
it('courses and rows', async () => { const l: string[] = []; for (const x of V6_OTHER_SUBJECTS) { const p = await loadPack(x.code as never); l.push(`${x.code}->${p.code} (theme ${x.home})`); } out('course', l.join(', '));
  out('rows', classRows(parseWeek('Mon Wed 4pm Art, Fri 4pm art, Fri 5pm Art, Tue 4pm Craft')).map(r => `${r.name} ${r.start} ${r.days.join('·')}`)); });
