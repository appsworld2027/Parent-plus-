// Today's facts for the signed-in coach: read once, again when the app comes back, and worked out afresh each minute.
import { feedbackForms } from '../students/forms';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { supabase } from '../../auth/client';
import { localParts } from '../../classes/model';
import { batchNames } from '../../staff/staffBatches';
import type { AboutCoach } from '../coachType';
import { lastKnown, staffQuestion } from '../coachType/staff';
import { academyMembers } from '../growth/academyRead';
import { useKept, waitingAttendance } from '../outbox';
import { asRemembered, type Origin } from '../classes/teachFacts';
import { seen, useReturned, useWent } from '../shell/seen';
import { deviceStorage } from '../../deviceStorage';
import { createAbsence } from './absence';
import { savedForOwner } from '../students/ownerReview';
import { loadTodayRows } from './load';
import { loadTeam } from './team';
import { movedOn, putOff } from './putOff';
import { askedSince } from './asked';
import './changes';
import { LONG_AWAY_DAYS, SHORT_AWAY_DAYS, awayDays } from './stage';
import { createVisit } from './visit';
import { buildToday, ended, todayKey, type TodayRows, type TodayView } from './model';
import { page } from './useNow';
import { startTicker } from './ticker';

const EMPTY: Omit<TodayRows, 'timezone'> = { batches: [], sessions: [], studentCount: 0, studentNames: [], batchStudents: {}, courseSince: null, runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, lastSeenAt: null, marks: {}, present: {}, about: {}, teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
/** `later`: the coach's "Remind me later" on a welcome back. */
export type Today = { view: TodayView | null; rows: TodayRows | null; failed: boolean; reload: () => void; later: () => void; /** The facts as the server has them now: at once, unless what is shown is still from before. null: they could not be read. */ sure: () => Promise<TodayRows | null>; /** The server ended this class. */ over: (sessionId: string) => void };
// On the web it outlives the tab, unlike deviceStorage, as src/auth/visit.ts does: two times and an id, no name.
const absence = createAbsence(Platform.OS === 'web' ? { getItem: async k => globalThis.localStorage.getItem(k), setItem: async (k, v) => { globalThis.localStorage.setItem(k, v); } } : deviceStorage);
const staffIn = staffQuestion(academy => academyMembers(supabase as never, academy)), aboutOf = lastKnown<AboutCoach>();

/** `asks`: whether to ask who else works here, which only the owner's coach type needs. */
export function useToday(academyId: string | null, userId: string, timezone: string, asks = false): Today {
  const [read, setRead] = useState<{ academy: string | null; rows: TodayRows; /** What Home showed before, until the answer of now is here. */ early?: boolean; /** The question it answers. */ ask?: string } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  const returned = useReturned(), waits = useKept('attendance'), adds = useKept('students'), went = useWent(), ask = [academyId, userId, timezone, again, returned, asks, waits, adds, went].join(' '); // what waited has arrived: count again (QA-DEF-13522)
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60_000));
  // The visit before this one, kept while Today is open so a welcome back does not vanish on the next read. A new day is a new visit, also when the app was never closed.
  const [visit] = useState(() => createVisit({ save: at => { if (supabase) void import('../../experience/service').then(m => m.markSeen(supabase as never, at)).catch(() => undefined); /* nothing waits for it, and it is not fetched before Home */ }, putOff, moved: movedOn, wasAway: (who, from, until) => absence.note(who.user, who.academy, from, until) })), opened = useRef(''), answer = useRef<Promise<TodayRows | null>>(Promise.resolve(null));
  const before = useRef<{ user: string; academy: string; day: string; at: string | null; asked: Promise<number> | null } | null>(null);
  useEffect(() => startTicker(now => setMinute(Math.floor(now / 60_000)), page), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') setAgain(n => n + 1); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let live = true, done = false;
    setFailed(false);
    if (!academyId) { setRead({ academy: null, rows: { timezone, ...EMPTY } }); return; }
    const day = localParts(new Date().toISOString(), timezone).date, who = `${userId} ${academyId} ${day}`, earlier = opened.current === who ? undefined : seen.peek<TodayRows>(todayKey(academyId, timezone)); opened.current = who;
    // Home was open earlier today: that at once, with what waits on this phone. A welcome back that is over does not come again; the server's answer follows.
    if (earlier?.lastSeenAt && localParts(earlier.lastSeenAt, timezone).date === day) void Promise.all([absence.read(userId, academyId), waitingAttendance(userId, academyId)]).then(([away, waiting]) => {
      if (live && !done) setRead(was => (was?.academy === academyId ? was : { academy: academyId, early: true, rows: { ...earlier, ...(earlier.teach.unread && { teach: { ...earlier.teach, waits: true } }), lastSeenAt: putOff.has(userId, academyId, day) || movedOn.has(userId, academyId, day) ? null : earlier.lastSeenAt, asked: 0, away, waiting } }));
    }, () => undefined);
    // The courses took too long and came after the rest (QA-DEF-15058): into what is shown, and into what Home opens with next time.
    let complete = (r: TodayRows) => r; const filled = (f: typeof complete) => { complete = f; seen.fill<TodayRows>(todayKey(academyId, timezone), r => { const now = f(r); return now === r ? r : asRemembered(now); }); if (live) setRead(was => { const rows = was && was.academy === academyId ? f(was.rows) : null; return rows && rows !== was!.rows ? { ...was!, rows } : was; }); };
    let fresh: TodayRows | null = null; // kept as visited just now: a Today opened again without a connection is not a welcome back
    answer.current = Promise.all([seen.read(todayKey(academyId, timezone), async () => { fresh = await loadTodayRows({ academyId, userId, timezone, batchNames, later: filled, staff: () => staffIn(academyId, asks), team: () => loadTeam(supabase, academyId, userId), spoken: () => feedbackForms.waiting(userId, academyId), ...(asks ? { forOwner: () => savedForOwner(academyId) } : {}) }); fresh = { ...fresh, about: aboutOf(userId, fresh.about) }; return asRemembered({ ...complete(fresh), lastSeenAt: new Date().toISOString() }); }), absence.read(userId, academyId), waitingAttendance(userId, academyId)]).then(async ([kept, away, waiting]) => {
      if (!live) return null; const rows = fresh ?? kept;
      const day = localParts(new Date().toISOString(), timezone).date;
      if (before.current?.academy !== academyId || before.current.user !== userId || before.current.day !== day) {
        const now = new Date(); before.current = { user: userId, academy: academyId, day, at: visit.open({ user: userId, academy: academyId, day }, rows.lastSeenAt, awayDays(rows.lastSeenAt, now, timezone), now), asked: null };
        const { at } = before.current, days = awayDays(at, now, timezone); if (at && days !== null && days >= SHORT_AWAY_DAYS && days < LONG_AWAY_DAYS) before.current.asked = askedSince(supabase as never, userId, at); // asked once for a visit
      }
      const { at } = before.current, asked = (await before.current.asked) ?? 0; if (!live) return null; done = true;
      const now = { ...complete(rows), lastSeenAt: at, asked, away, waiting }; setRead({ academy: academyId, rows: now, ask }); return now;
    }).catch(() => { done = true; if (live) { setRead(was => (was?.early ? null : was)); setFailed(true); } return null; }); // refused: said, not hidden behind what was there before
    return () => { live = false; };
  }, [academyId, userId, timezone, again, returned, asks, waits, adds, went, visit]);
  // One academy's figures are never shown under another.
  // Once it is asked again, what stands here is from before: shown as it was, and no lesson is saved from it (F1 of #962).
  const shown = read && read.academy === academyId ? read.rows : null, older = !!shown && read!.ask !== ask;
  const rows = useMemo(() => (shown && older && !(shown.teach as Origin).remembered ? { ...shown, teach: { ...shown.teach, remembered: true } } : shown), [shown, older]);
  const view = useMemo(() => (rows ? buildToday(rows, new Date()) : null), [rows, minute]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock is read when the minute turns
  const reload = useCallback(() => setAgain(n => n + 1), []);
  useEffect(() => () => visit.leave(new Date()), [visit]);
  // "Later" keeps the visit before this one as the last one, so the welcome back is there again at the next opening or the next day, and not again before.
  const later = useCallback(() => visit.later(), [visit]);
  const early = !!read?.early, sure = useCallback(async () => { if (!early) return rows; for (;;) { const asked = answer.current, now = await asked; if (asked === answer.current) return now; } }, [early, rows]);
  // Told by the server: Home goes on at once and reads again behind it, and so does the next opening.
  const over = useCallback((id: string) => { const end = (r: TodayRows): TodayRows => ended(r, id, new Date()); seen.change<TodayRows>('today ', end); setRead(was => was && { ...was, rows: end(was.rows) }); }, []);
  return { view, rows, failed: failed && !rows, reload, later, sure, over };
}
