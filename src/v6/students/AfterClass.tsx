// The part "After class" of Feedback (V6.6-CHG-50): the class that waits for its review, or the last one reviewed, and the ways to what was kept. Only this coach's own classes and reviews.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { supabase } from '../../auth/client';
import { appRole } from '../../auth/role';
import { useAuth } from '../../auth/AuthProvider';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { ListRow, Mark, SectionTitle } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { classesOf } from '../classes/model';
import { useClasses } from '../classes/useClasses';
import { ReviewCard, ReviewRow, DraftCard, ownRow, useMemory } from '../memory';
import { useRecordings } from '../record/recordings/screens';
import { drafts, useDraftReview } from '../review/drafts';
import { TabScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import { seen, useReturned } from '../shell/seen';
import { classTime } from '../today/model';
import { loadTeam, type Team } from '../today/team';
import { FeedbackHeading as Heading } from './FeedbackHeading';
import { dayIn } from './service';
import { afterClass } from './fromReview';
import { SmallTiles } from './SmallTiles';

/** Under the two tabs, whose own 10 points stay when cards stand closer (V6 takes the larger of two neighbours). */
const TOP = 10.5, WAIT_MS = 2500;
/** Who else teaches here (an owner does not review those groups), and since when this coach does. null while it is asked. */
function useTeam(academy: string, user: string, turn: number): { team: Team | null; failed: boolean } {
  const key = `${academy} ${user}`, returned = useReturned(), [read, setRead] = useState<{ key: string; team: Team | null } | null>(null);
  useEffect(() => { if (!academy) return; let live = true; void seen.read(`team ${key}`, () => loadTeam(supabase, academy, user)).then(x => { if (live) setRead({ key, team: x }); }, () => { if (live) setRead(was => (was?.key === key && was.team ? was : { key, team: null })); }); return () => { live = false; }; }, [academy, user, key, returned, turn]);
  const mine = read?.key === key ? read : null; return { team: mine ? mine.team : seen.peek<Team>(`team ${key}`) ?? null, failed: !!mine && !mine.team };
}
/** True once `ready`, or when that takes too long. */
export function useSoon(ready: boolean, ask = ''): boolean {
  const [late, setLate] = useState<string | null>(null);
  useEffect(() => { if (ready) return; const timer = setTimeout(setLate, WAIT_MS, ask); return () => clearTimeout(timer); }, [ready, ask]);
  return ready || late === ask;
}
export function AfterClass({ tabs }: { tabs: React.ReactNode }) {
  const { t } = useLook(), shell = useShell(), role = useAuth().academy, data = useClasses(), { rows, now, userId, academyId, timezone } = data, memory = useMemory(academyId ? null : undefined), [turn, setTurn] = useState(0), { team, failed: teamFailed } = useTeam(academyId, userId, turn), draft = useDraftReview(userId, academyId), kept = useRecordings();
  const admin = appRole(role) === 'Admin'; // the owner and the coaches review their classes (V6-GAP-26)
  const all = useMemo(() => (rows ? classesOf(rows, now).map(c => ({ id: c.id, batchId: c.batchId, name: c.name, startsAt: c.session.starts_at, endsAt: c.session.ends_at, over: c.over, cancelled: c.cancelled })) : []), [rows, now]);
  const { waiting, reviews } = useMemo(() => afterClass(admin ? [] : all, memory.rows, team, now), [admin, all, memory.rows, team, now]);
  const known = memory.days !== null, soon = useSoon((known || memory.failed) && (!!team || teamFailed), academyId), again = () => { data.reload(); memory.again(); setTurn(n => n + 1); }, owner = appRole(role) === 'Owner';
  const frame = (body: React.ReactNode) => <TabScreen><Heading>{t('common.feedback')}</Heading>{tabs}{body}</TabScreen>;
  // As every whole screen that loads or failed, V6 draws nothing beside it.
  if (data.failed || (academyId && (!rows || !soon))) return <TabScreen><Heading>{t('common.feedback')}</Heading>{data.failed ? <ErrorCard onRetry={again} /> : <Loading />}</TabScreen>;
  const groups = rows?.batches.filter(b => !b.archived_at) ?? [], none = !groups.length, empty = !rows?.students.some(s => !(s as { archived_at?: string | null }).archived_at);
  const other = none ? t(appRole(role) === 'Admin' ? 'a_assigned.owner-adds' : 'a_assigned.none-yet') : t('addstudents.owner-adds-message');
  const at = (c: { id: string; batchId: string }) => ({ class: { sessionId: c.id, batchId: c.batchId } }), last = reviews[0], count = reviews.length;
  /** Two groups of one name on one day are told apart by their time (V6-GAP-25). */
  const day = (iso: string) => dayIn(timezone, new Date(iso)), called = (c: (typeof all)[number]) => (all.some(o => o.id !== c.id && !o.cancelled && o.name === c.name && day(o.startsAt) === day(c.startsAt)) ? `${c.name}, ${classTime(c.startsAt, c.endsAt, timezone)}` : c.name);
  const card = draft ? <DraftCard top={TOP} name={draft.class.name} startsAt={draft.class.startsAt} timeZone={timezone} onContinue={() => shell.review({ class: { sessionId: draft.class.session, batchId: draft.class.batch }, start: 'resume' })} onDiscard={() => { void drafts.discard(userId); }} />
    : none || empty ? <EmptyCard icon="🎙" title={t('feedback.first-review')} message={owner ? t('feedback.first-review-message') : other} action={owner ? t(none ? 'feedback.add-my-schedule' : 'addstudents.add-students') : undefined} onPress={() => shell.go(none ? 'b_schedule' : 'addstudents')} />
    // Not known which classes are reviewed, or whose they are: none is offered.
    : !known || (!team && !admin) ? <ErrorCard part onRetry={again} />
    : waiting.length ? waiting.map((c, i) => { const row = ownRow(memory.rows, c.id); return <ReviewCard key={c.id} top={i ? undefined : TOP} name={called(c)} startsAt={c.startsAt} timeZone={timezone} notes={null} moments={new Set(row?.notes.map(n => n.capture ?? n.id)).size} onReview={() => shell.review(at(c))} onTalk={() => shell.review({ ...at(c), start: 'talk' })} onOpen={() => undefined} />; })
    : last ? <><ReviewCard top={TOP} name={last.className} startsAt={last.startsAt} timeZone={timezone} notes={last.notes.length} waits={ownRow(memory.rows, last.session)?.waits} moments={0} onReview={() => undefined} onTalk={() => undefined} onOpen={() => shell.go('crec', { session: last.session })} />
      <Btn title={t('feedback.add-to-review')} onPress={() => shell.review({ class: { sessionId: last.session, batchId: last.batch }, start: 'add' })} style={{ marginTop: 11 }} /></>
    : <EmptyCard icon="🎙" title={t('feedback.first-review')} message={t(admin ? 'feedback.coaches-review' : 'feedback.first-review-waits')} {...(!admin && { action: t('rev.write-to-parent'), onPress: () => shell.go('feedback', { pane: 'msg' }) })} />;
  if ((none || empty) && !draft && !count) return frame(card);
  const batch = waiting[0]?.batchId ?? last?.batch ?? groups[0]?.id;
  return frame(<>{card}
    <SmallTiles items={[{ title: t('chist.class-history'), sub: !known ? '' : count === 1 ? t('feedback.one-review') : t('feedback.count-reviews', { count }), onPress: () => shell.go('chist', batch ? { batch } : {}) }, { title: t('teach.my-teaching'), sub: t('teach.only-you'), onPress: () => shell.go('teach') }]} />
    {/* Counted only when the whole list is known, not from what this phone holds. */}
    <ListRow lead={<Mark tone="number" weight={700}>🎙</Mark>} title={t('recs.recordings')} sub={kept.list?.length && !kept.part ? t('feedback.recordings-count', { count: kept.list.length }) : t('feedback.recordings-line')} right="›" last={!count} onPress={() => shell.go('recs')} />
    {count > 0 && <><SectionTitle>{t('feedback.earlier-reviews')}</SectionTitle><View>{reviews.slice(0, 4).map((d, i, l) => <ReviewRow key={d.session} last={i === l.length - 1} day={d} timeZone={timezone} onPress={() => shell.go('crec', { session: d.session })} />)}</View></>}</>);
}
