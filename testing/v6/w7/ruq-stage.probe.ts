// Q301: Today in V6's lifecycle stages 3 to 12, four subjects, beside the prototype; read by eye.
import { test } from '@playwright/test';
import * as W6 from '../w6-support';
import { OUT, PROTO, differences, measure, note } from './ruq-kit';
import { prototype } from '../compare';
const at = W6.at, D = '2026-12-23', kids = (s: string) => W6.KIDS[s].map((name, i) => ({ id: `k${i}`, name, archived_at: null }));
const S = (id: string, d: string, h = 16) => ({ id, batch_id: 'b1', starts_at: at(d, `${h}:00`), ends_at: at(d, `${h + 1}:00`), status: 'scheduled', attendance_revision: d < D ? 1 : 0 });
const weeks = [S('w1', '2026-11-30'), S('w2', '2026-12-07'), S('w3', '2026-12-14'), S('mon', '2026-12-21'), S('tue', '2026-12-22'), S('wed', D), S('fri', '2026-12-25'), S('fri2', '2026-12-25', 18)];
for (const [i, subject] of (['drawing', 'phonetics', 'gymnastics', 'football'] as const).entries()) for (const st of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) test(`stage ${st} ${subject}`, async ({ page, browser }) => {
  const cls = st !== 2 && st !== 4, stu = ![2, 3, 6].includes(st), k = kids(subject), who = W6.SUBJECTS[i], now = at(D, st === 8 ? '16:20' : st === 9 ? '17:05' : '13:50');
  await W6.openToday(page, who, { now, tables: { batches: cls ? [{ id: 'b1', name: 'Beginners', archived_at: null }] : [], class_sessions: cls ? weeks : [], students: stu ? k : [], enrolments: cls && stu ? k.map((x, n) => ({ id: `e${n}`, batch_id: 'b1', student_id: x.id, starts_on: '2026-01-01', ends_on: null })) : [], batch_teaching_paths: st >= 6 ? [{ batch_id: 'b1', created_at: at('2026-12-21', '09:00') }] : [],
    voice_drafts: st === 10 ? [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: null, text: 'Today the group worked well together.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }, { id: 'i2', student_id: 'k1', text: 'Showed real focus today.', status: 'pending', scope: 'student', name_unclear: false, flag_category: null }] }] : [],
    attendance: st === 9 ? k.map(() => ({ session_id: 'wed' })) : [], coach_persona: [{ prefs: st === 11 ? { lastSeenAt: at('2026-12-14', '09:00') } : st === 12 ? { lastSeenAt: at('2026-11-01', '09:00') } : {} }] } });
  await page.waitForTimeout(900); const p = await prototype(browser, 'today', { ms: 3600, state: `S.exp='${PROTO[subject]}';S.theme=0;S.pal=0;S.teach=null;setStage(${st === 2 ? 3 : st});${st === 2 ? 'setStage(7);S.f={b:false,s:false,c:false,live:false,done:false,fbq:0,away:""};S.sessions=[];S.kids=[]' : ''}` });
  const n = `${String(st).padStart(2, '0')}-${subject}`; await p.locator('#p1').screenshot({ path: `${OUT}stage/${n}-v6.png` }); await page.screenshot({ path: `${OUT}stage/${n}-app.png` });
  note('stage', { st, subject, d: differences(await measure(p, '#p1'), await measure(page, '[data-testid=v6-today]'), ['9:41', '▂▄▆ ᯤ ▮']) });
});
