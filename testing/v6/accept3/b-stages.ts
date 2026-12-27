import { type Browser } from '@playwright/test';
import { again, check, clock, enter, one, outlined, phone, put, shot, type Facts } from './b-kit';
const WEEK: [string, number, string?][] = [['2026-12-21 16:00', 60], ['2026-12-23 16:00', 60], ['2026-12-25 16:00', 60], ['2026-12-28 16:00', 60], ['2026-12-30 16:00', 60]];
/** Facts, and what the table of specification section 3 asks to be seen; `not`: what must not be there. */
const STAGES = (child: string): [string, Facts, RegExp[], RegExp, number][] => [
  ['02', { classes: false, kids: false }, [/Tell us when you teach/i], /Next class|Turn them into|Pick a course|in progress/i, 1],
  ['04', { classes: false }, [/Turn them into a class/i, new RegExp(child)], /Next class in|Pick a course|Tell us when you teach\b(?! and)/i, 1],
  ['03', { kids: false, dates: WEEK }, [/Next class \| in 23 h \d\d m \d\d s \| Fri, 4 – 5 PM/i, /Explore/], /choose a course|Add your first students|Pick a course|Your students/i, 0],
  ['06', { kids: false, course: true, dates: WEEK }, [/Add your first students/i, /Next class/i, /Week 1 of 4/i], /choose a course|Pick a course/i, 1],
  ['05', { dates: WEEK }, [/Pick a course for these classes/i, /2 students · choose a course/i], /Add your first|course confirmed|of 4/i, 1],
  ['07', { course: true, dates: WEEK, marks: ['2026-12-21 16:00', '2026-12-23 16:00'] }, [/Next class/i, /2 students · course confirmed/i, /Explore what.s ready/i, /Week 1 of 4/i], /choose a course|Pick a course|Add your first students/i, 0],
  ['08', { course: true, dates: [...WEEK, ['2026-12-24 16:00', 60]] }, [/Class in progress/i, /4:00 – 5:00 PM/, /0 of 2 marked present/, /Mark attendance/, /Quick note/, /End class/], /Next class|Nice class/i, 1],
  ['09', { course: true, dates: [...WEEK, ['2026-12-24 14:30', 60]], marks: ['2026-12-24 14:30'] }, [/That.s 3 this\s*\|?\s*week/i, /Attendance saved/i], /in progress/i, 1],
  ['09b', { course: true, dates: [...WEEK.slice(1), ['2026-12-24 14:30', 60]] }, [/That.s 2 this\s*\|?\s*week/i], /in progress|Attendance saved/i, 1],
  ['10', { course: true, dates: WEEK, drafts: ['Kept a steady hand today.', 'The group worked well together.'] }, [/Ready for your approval/i, /2 updates are waiting/i, /Kept a steady hand today/, /Whole group/i, /Approve and send all/, /Review one by one/], /in progress|Welcome back/i, 1],
  ['11', { course: true, dates: WEEK, away: '2026-12-15 10:00' }, [/Good to\s*\|?\s*see you/i, /Everything is safe/i, /Next class/i], /No rush|Ready for your approval/i, 0],
  ['12', { course: true, dates: WEEK, away: '2026-11-10 10:00' }, [/We kept it all safe/i, /changed/i, /remind me later/i, /Nothing was deleted/i], /Good to see you/i, 1],
];
export async function walk(br: Browser, tag: string, name: string, subject: string, cls: string, kids: [string, string], g: string, some?: string[]) {
  const p = await phone(br, { reducedMotion: 'no-preference' }); await clock(p); await p.goto('/'); await p.waitForTimeout(700); const w1 = (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); check(`STG01 ${subject}`, /Get started/.test(w1) && /I already have an account/.test(w1) && !/Today/.test(w1), w1); if (!some) await shot(p, `stg01-${subject}`);
  const o = one(tag, name, subject, cls, kids, g); put(o, { classes: false, kids: false }); await enter(p, o.email);
  for (const [n, f, must, not, rings] of STAGES(kids[0].split(' ')[0])) { if (some && !some.includes(n)) continue; put(o, f); const w = await again(p), r = await outlined(p); await shot(p, `stg${n}-${subject}`);
    const miss = must.filter(m => !m.test(w)).map(String); check(`STG${n} ${subject}`, !miss.length && !not.test(w), { miss, not: w.match(not)?.[0], w }); check(`R16 stg${n} ${subject}`, r.length === rings && r.length <= 1, r); }
  return { p, o };
}
