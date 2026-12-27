// P303, tester B: Today, Classes, kinds of coach. Facts are put into the rows of one made-up coach; the screen is read afterwards.
import type { Page } from '@playwright/test';
import { make, signIn, sql, words } from './kit';
export * from './kit';
/** The clock of the browser: Thu 24 Dec 2026, 16:20 in India, unless a check says otherwise. It goes on by itself. */
export const AT = '2026-12-24T16:20:00+05:30';
export const clock = (p: Page, at = AT) => p.clock.install({ time: new Date(at) });
export type One = { email: string; id: string; ac: string; b: string; kids: string[] };
/** A coach with one class row and `names` as children, all through the API; no dates yet. */
export const one = (tag: string, name: string, subject: string, cls: string, names: string[], g = 'F', age = 8) => { const r = make<{ o: { email: string; id: string; ac: string }; b: string; k: string[] }>(tag, `o=coach('${tag}',${JSON.stringify(name)},('${subject}',),gender='${g}'); b=batch(o,${JSON.stringify(cls)}); k=[kid(o,n,[b],age=${age}) for n in ${JSON.stringify(names)}]; out(OUT,o=o,b=b,k=k)`); return { ...r.o, b: r.b, kids: r.k } as One; };
export type Facts = { classes?: boolean; kids?: boolean; course?: boolean; /** "2026-12-24 16:00" in India, [start, minutes, status?] */ dates?: [string, number, string?][]; run?: [string, string, string | null] | null; drafts?: string[]; away?: string | null; marks?: string[] };
/** Makes the rows say exactly these facts and nothing else. */
export function put(o: One, f: Facts) {
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`, tz = (s: string) => `timestamp ${q(s)} at time zone 'Asia/Kolkata'`;
  const ids = `(select id from class_sessions where academy_id='${o.ac}')`;
  sql([
    `delete from voice_notes where academy_id='${o.ac}'`, `delete from observations where academy_id='${o.ac}'`, `delete from attendance_history where session_id in ${ids}`, `delete from attendance where session_id in ${ids}`, `delete from class_runs where academy_id='${o.ac}'`, `delete from class_reschedules where academy_id='${o.ac}'`, `delete from session_plans where batch_id='${o.b}'`, `delete from class_sessions where academy_id='${o.ac}'`,
    `update batches set archived_at=${f.classes === false ? 'now()' : 'null'} where academy_id='${o.ac}'`, `update students set archived_at=${f.kids === false ? 'now()' : 'null'} where academy_id='${o.ac}'`,
    `delete from batch_teaching_paths where academy_id='${o.ac}'`,
    ...(f.course ? [`insert into batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values('${o.ac}','${o.b}',1,'[{"name":"Week one","when":"Week 1","acts":["Play a game"],"signs":["Joins in"]}]','${o.id}',${tz('2026-12-21 09:00')})`] : []),
    ...(f.dates ?? []).map(([at, m, st]) => `insert into class_sessions(academy_id,batch_id,starts_at,ends_at,status) values('${o.ac}','${o.b}',${tz(at)},${tz(at)}+interval '${m} min','${st ?? 'scheduled'}')`),
    ...(f.run ? [`insert into class_runs(session_id,academy_id,batch_id,started_at,ended_at) select id,academy_id,batch_id,${tz(f.run[1])},${f.run[2] ? tz(f.run[2]) : 'null'} from class_sessions where academy_id='${o.ac}' and starts_at=${tz(f.run[0])}`] : []),
    ...(f.marks ?? []).map(at => `insert into attendance(session_id,academy_id,batch_id,student_id,status,updated_at) select s.id,s.academy_id,s.batch_id,k.id,'present',s.ends_at from class_sessions s, students k where s.academy_id='${o.ac}' and k.academy_id=s.academy_id and s.starts_at=${tz(at)}; update class_sessions set attendance_revision=1 where academy_id='${o.ac}' and starts_at=${tz(at)}`),
    ...(f.drafts ?? []).map((t, i) => `with n as (insert into voice_notes(academy_id,batch_id,created_by,storage_path,state,duration_seconds) values('${o.ac}','${o.b}','${o.id}','q303/'||gen_random_uuid(),'drafted',9) returning id), d as (insert into voice_drafts(voice_note_id,academy_id,transcript) select id,'${o.ac}','Fictional' from n returning id) insert into voice_draft_items(draft_id,academy_id,student_id,text,scope) select id,'${o.ac}',${i ? 'null' : `'${o.kids[0]}'`},${q(t)},'${i ? 'batch' : 'student'}' from d`),
    `insert into coach_persona(user_id,prefs) values('${o.id}','{}') on conflict (user_id) do nothing`,
    `update coach_persona set prefs=(prefs-'lastSeenAt')${f.away ? `||jsonb_build_object('lastSeenAt',to_char((${tz(f.away)}) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))` : ''} where user_id='${o.id}'`,
  ].join(';\n'));
}
/** The outlined "next step" cards on the screen: those with the inner blue ring. */
export const outlined = (p: Page) => p.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-] *')].filter(e => getComputedStyle(e).boxShadow.includes('inset') && (e as HTMLElement).offsetHeight > 30).map(e => (e as HTMLElement).innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 90)));
/** Opens the app again. With no class yet it opens on step 3 of setup: "I'll add this later" is used, and said. */
export async function again(p: Page) { await p.reload(); return settle(p); }
export async function settle(p: Page) { const step = p.getByTestId('v6-b_schedule'); await p.getByTestId('v6-today').or(step).first().waitFor({ timeout: 20000 }); let via = ''; if (await step.count()) { via = '[step 3 first] '; await p.getByRole('button', { name: /add this later/ }).click(); }
  await p.getByTestId('v6-today').waitFor(); await p.getByRole('button', { name: /Today$/ }).last().waitFor(); await p.waitForTimeout(1500); return via + await words(p); }
export async function enter(p: Page, mail: string) { await signIn(p, mail); return settle(p); }
