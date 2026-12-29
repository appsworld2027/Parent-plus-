// V6-SCR-27, route `student` (V6.6-CHG-49): what the coach noted about one child, in three parts, the parent, and the ways to record and to write. V6-ACT-49.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { appRole } from '../../auth/role';
import { Conversation } from '../extra/Conversation';
import type { FamilyRow } from '../../roster/families';
import { loadFamilies } from '../../roster/familiesService';
import { BottomBar } from '../../ui/v6/bars';
import { Btn, TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { named } from '../../ui/v6/named';
import { Banner, Card, Label, LinkCard, Quiet, SectionTitle, Segments, Space, Title } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Body, Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import type { Params } from '../shell/nav';
import { seen, useReturned } from '../shell/seen';
import { Enrolment, Families, SafetyNote, can } from '../more';
import { SpellingOfChild, useSpellings } from '../names/Spelling';
import { NameRow } from './NameRow';
import { ParentSheet } from './ParentSheet';
import { childrenOf, inClassToday, type Session } from './model';
import { useLesson } from '../classes/lesson';
import { forChildPage, useMemory, type MemoryNote, type Moment } from '../memory';
import { RecordingRow } from '../record/recordings/views';
import { useRecordings } from '../record/recordings/screens';
import { SharedImage, useShares } from '../picture';
import { agreedTo, useAgreement } from './agreements';
import { Moments, NextSteps, Overview, RecordAMoment, useChildMoments } from './ChildMemory';
import { withoutNote, daysOf, everyoneIn, lastBegun, nextClass } from './childPage';
import { dayIn, putInClass } from './service';
import { usePeople } from './usePeople';

const PARENT = { not_invited: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], left: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], invited: ['student.invited', 'student.invited-message'], requested: ['student.asked', 'student.asked-message'], reading: ['shell.loading', null], unread: ['student.parent-not-read', 'student.parent-not-read-message'], connected: ['student.connected', 'student.connected-message'], unknown: ['student.parent-unknown', 'student.parent-unknown-message'] } as const;

type Part = 'over' | 'moments' | 'next';
/** The part a moment was opened from, so Back returns to it. Opening the child afresh starts at Overview, as in V6.6. */
let left: { /** This very place in the app: Back finds it, another way in does not. */ at: Params; part: Part } | null = null;
seen.onForget(() => { left = null; });
/** The page does not wait longer than this for the notes: everything else on it works without them. */
const WAIT_MS = 2500;
/** Opened at the parent (`to: 'parent'`, from Notifications and from Families): Next steps, with the request or the invitation in sight. Once for each way in: Back to this place finds the child, not the sheet. */
const shownParent = new WeakSet<Params>();
/** Opened again for a child while it is open, from Families in it: a new page, not the old one with its parts still open (QA-DEF-15036). */
export function StudentScreen({ params }: { params: Params }) {
  const place = useRef({ params, n: 0 }); if (place.current.params !== params) place.current = { params, n: place.current.n + 1 };
  return <Child key={place.current.n} params={params} />;
}
function Child({ params }: { params: Params }) {
  const { t } = useLook(), shell = useShell(), { academy, role, timezone, people, failed, missed, reload } = usePeople(true, true), owner = appRole(role) === 'Owner';
  const spelt = useSpellings(academy), today = dayIn(timezone), id = params.student ?? '';
  const memory = useMemory(null), agreement = useAgreement(academy, id), { shares } = useShares({ student: id }), [part, setPart] = useState<Part>(() => { const was = left; left = null; return was?.at === params ? was.part : params.to === 'parent' ? 'next' : 'over'; }), [late, setLate] = useState(false);
  const [family, setFamily] = useState<FamilyRow | null | undefined>(undefined), [familyFailed, setFamilyFailed] = useState(false), [again, setAgain] = useState(0);
  const [picking, setPicking] = useState(false), [inviting, setInviting] = useState(() => params.to === 'parent' && !shownParent.has(params)), [talking, setTalking] = useState(false), [busy, setBusy] = useState(false), [notSaved, setNotSaved] = useState(false), lock = useRef(false), returned = useReturned();
  const [behind, setBehind] = useState<'safety' | 'classes' | 'families' | null>(null);
  useEffect(() => { if (params.to === 'parent') shownParent.add(params); }, [params]);
  useEffect(() => { const timer = setTimeout(setLate, WAIT_MS, true); return () => clearTimeout(timer); }, []);
  useEffect(() => {
    let live = true; if (!academy || !id) return;
    void seen.read(`families ${academy}`, () => loadFamilies(academy)).then(all => { if (live) { setFamily(all.find(f => f.student_id === id) ?? null); setFamilyFailed(false); } }, () => { if (live) { setFamily(undefined); setFamilyFailed(true); } });
    return () => { live = false; };
  }, [academy, id, again, returned]);
  const retry = () => { reload(); memory.again(); setAgain(n => n + 1); };
  const kid = people && childrenOf(people.roster, today).find(k => k.id === id), theirs = useMemo(() => kid?.classes.map(c => c.id) ?? [], [kid?.classes.map(c => c.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps -- the list is made anew each time; its classes are what counts
  // Only class dates that count for this child, and every line of them through the rule about names (V6-R-84).
  const child = { id, name: kid?.name ?? '' }, days = useMemo(() => daysOf(memory.days ?? [], id, theirs), [memory.days, id, theirs]), children = useMemo(() => everyoneIn(memory.children, memory.rows), [memory.children, memory.rows]), moments = useChildMoments({ days, child, children, spellings: spelt.s });
  const recordings = useRecordings(), lone = useMemo(() => (memory.days ? withoutNote(recordings.list ?? [], id, new Set(moments.map(m => m.note.capture)), title => forChildPage({ body: title, quote: null }, children, id, t).body) : []), [recordings.list, memory.days, moments, id, children, t]);
  const plan = people?.teach.sessions as Session[] | undefined, coming = plan ? nextClass(plan, theirs, Date.now()) : null, lesson = useLesson(coming && { id: coming.id, batchId: coming.batch_id, session: coming }, people?.teach);
  // Nothing could be read afresh and nothing is known of the child: V6's own screen for that. Only the notes missing: the rest of the page works.
  if (failed || (missed && memory.failed)) return <Page title={kid?.name ?? t('common.students')}><ErrorCard onRetry={retry} /></Page>;
  if (!people || !spelt.settled || (kid && !memory.days && !memory.failed && !late)) return <Page title={kid?.name ?? t('common.students')}><Loading /></Page>;
  if (!kid) return <Page title={t('common.students')}><EmptyCard icon="🙂" title={t('student.not-found')} message={t('student.not-found-message')} action={t('common.students')} onPress={() => shell.tab('students')} /></Page>;

  // The family's existing conversation, opened in place as Notifications does: V6 draws none (05-DECISIONS ruling 3). The server gives it to the owner only.
  const link = owner && family?.status === 'connected' ? family.link_id : null;
  if (talking && link) return <View style={{ flex: 1 }}><TitleBar title={t('notif.messages')} onBack={() => setTalking(false)} />
    <Body><Conversation student={kid.id} link={link} role="coach" onLost={how => shell.toast(t(how === 'lost' ? 'conversation.lost-after-leaving' : 'conversation.unknown-after-leaving', { name: t('notif.name-family', { name: kid.name }) }), 8000)} otherName={t('notif.name-family', { name: kid.name })} timezone={timezone} /></Body><BottomBar tab="students" onTab={shell.tab} /></View>;

  // Kept screens V6 does not draw, opened in place (05-DECISIONS section 1, ruling 3; QA-DEF-13306). Coming back reads the child again.
  const back = () => { setBehind(null); retry(); };
  if (behind === 'safety') return <SafetyNote student={kid.id} name={kid.name} onBack={back} />;
  if (behind === 'classes') return <Enrolment student={kid.id} name={kid.name} onBack={back} />;
  if (behind === 'families') return <Families onBack={back} />;

  const classes = people.roster.batches.filter(b => !b.archived_at), [title, words] = PARENT[family?.status ?? (family === null ? 'not_invited' : !owner ? 'unknown' : familyFailed ? 'unread' : 'reading')], line = family?.status === 'connected' && !link ? 'student.connected-no-messages' as const : words; // only the owner's tap opens messages (QA-DEF-13567)
  // V6.6 says what the parent agreed to; where that is not known, V6.5's own words stand.
  const shared = shares?.length ?? 0, head = shared ? t(shared === 1 ? 'student.one-picture-shared' : 'student.count-pictures-shared', { count: shared }) : t(title), plainly = line === 'student.invite-with-consent-we-never-message-without', after = line ? t(agreement && plainly ? 'student.we-never-message-without-you' : line) : '', about = agreement ? `${t(agreedTo(agreement))} ${after}`.trim() : after;
  const parent = <><Label>{t('common.parent')}</Label><Title>{head}</Title><Quiet>{about}</Quiet></>, saying = (opens: string) => named(t('common.parent'), head, about, opens);
  const join = async (batch: { id: string; name: string }) => {
    if (lock.current || !academy) return; lock.current = true; setBusy(true); setNotSaved(false);
    try { await putInClass(academy, batch.id, kid.id); setPicking(false); shell.toast(t('student.added-to-class', { student: kid.name, className: batch.name })); retry(); }
    catch { setNotSaved(true); } finally { lock.current = false; setBusy(false); }
  };
  const feedback = () => kid.classes.some(c => inClassToday(people.roster, c.id, today).some(k => k.id === kid.id)) ? shell.go('feedback', { student: kid.id, pane: 'msg' }) : shell.toast(t(kid.classes.some(c => inClassToday(people.roster, c.id, today, true).some(k => k.id === kid.id)) ? 'student.paused-for-now' : 'student.add-to-a-class-first', { student: kid.name }));
  // Asked at the tap: a class may have begun since this page was drawn.
  const record = () => { const begun = lastBegun(people.sessions, people.roster.enrolments.filter(e => e.student_id === kid.id), Date.now(), iso => dayIn(timezone, new Date(iso))); shell.record({ studentIds: [kid.id], purpose: 'student', ...(begun && { class: { sessionId: begun.id, batchId: begun.batch_id } }) }); };
  const shareOf = (n: MemoryNote) => (n.capture && shares?.find(s => s.capture_id === n.capture)) || null;
  const open = (m: Moment) => { left = { at: params, part }; const share = shareOf(m.note); if (share) shell.go('shr1', { share: share.id }); else if (m.note.capture && m.note.mine) shell.go('rec1', { id: m.note.capture }); else shell.go('crec', { session: m.day.session }); };
  const all = { days, child, children, timeZone: timezone };
  return <Page title={kid.name} sub={kid.classes.map(c => c.name).join(' · ') || t('students.not-in-a-class-yet')}>
    <Segments label={t('student.parts', { student: kid.name })} items={[{ id: 'over' as const, name: t('student.overview') }, { id: 'moments' as const, name: moments.length ? t('student.moments-count', { count: moments.length }) : t('student.moments') }, { id: 'next' as const, name: t('student.next-steps') }]} value={part} onChange={setPart} />
    {/* Not read: nothing is claimed about the child, and the rest of the page works as before. */}
    {!memory.days ? memory.failed ? <ErrorCard part onRetry={memory.again} /> : <Card><Quiet>{t('shell.loading')}</Quiet></Card> : part === 'over' ? <Overview {...all} moments={moments} /> : part === 'moments' ? <Moments moments={moments} name={kid.name} timeZone={timezone} onOpen={open} rest={lone.length > 0 && <><SectionTitle>{t('student.without-a-note')}</SectionTitle><View>{lone.map((r, i) => <RecordingRow key={r.id} r={r} timezone={timezone} last={i === lone.length - 1} onOpen={rec => { left = { at: params, part }; shell.go('rec1', { id: rec }); }} />)}</View></>} picture={n => { const s = shareOf(n); return s && <SharedImage small share={s} />; }} /> : <NextSteps {...all} lesson={lesson.plan} />}
    {/* Only the owner may invite and approve a parent; the server refuses anyone else. */}
    {part === 'next' && (owner && family?.status !== 'connected' ? <Card label={saying(t('student.connect-parent', { student: kid.name }))} onPress={() => setInviting(true)}>{parent}</Card> : link ? <Card label={saying(t('student.messages-with', { student: kid.name }))} onPress={() => setTalking(true)}>{parent}</Card> : <Card>{parent}</Card>)}
    {!kid.classes.length && owner && <Btn title={t('student.add-to-a-class')} onPress={() => classes.length ? (setNotSaved(false), setPicking(true)) : shell.go('b_schedule')} style={{ marginTop: 11 }} />}
    {kid.classes.length > 0 && <><RecordAMoment name={kid.name} under={!!memory.days && part === 'moments' && moments.length > 0 && !lone.length} onPress={record} /><Space /></>}
    <Btn kind="main" title={t('student.share-feedback-for-student', { student: kid.name })} onPress={feedback} />
    {/* The database lets the owner, and a coach of a class the child is in, correct a name. */}
    {(owner || (appRole(role) === 'Coach' && kid.classes.length > 0)) && <><NameRow child={kid} onChanged={() => { spelt.renamed(kid.id); retry(); }} />{!spelt.late && <SpellingOfChild key={kid.name} child={kid} spelt={spelt} />}</>}
    {can.safetyNote(role) && <LinkCard title={t('safety_card.safety-card')} onPress={() => setBehind('safety')} />}
    {can.enrolment(role) && <LinkCard title={t('student.pause-move-or-leave')} onPress={() => setBehind('classes')} />}
    {can.families(role) && <LinkCard title={t('families.families-connected')} onPress={() => setBehind('families')} />}
    {spelt.late && (owner || (appRole(role) === 'Coach' && kid.classes.length > 0)) && <SpellingOfChild key={kid.name} child={kid} spelt={spelt} />}
    <Sheet visible={picking} title={t('student.choose-a-class')} onClose={() => { if (!busy) setPicking(false); }}>
      {classes.map(b => <LinkCard key={b.id} title={b.name} onPress={() => { void join(b); }} />)}
      {/* In the sheet: a toast would lie under it. */}
      {notSaved && <Banner>{t('student.not-saved')}</Banner>}
      <Btn title={t('student.a-new-class')} disabled={busy} onPress={() => { setPicking(false); shell.go('b_schedule'); }} style={{ marginTop: 14 }} />
    </Sheet>
    {academy && <ParentSheet visible={inviting && owner && family?.status !== 'connected' && (family !== undefined || familyFailed)} academy={academy} child={kid} onConnected={() => shell.toast(family?.held_count ? t('student.connected-and-delivered', { count: family.held_count }) : t('student.connected'))} onClose={() => setInviting(false)} onChanged={() => { seen.drop(`families ${academy}`); setAgain(n => n + 1); }} />}
  </Page>;
}
