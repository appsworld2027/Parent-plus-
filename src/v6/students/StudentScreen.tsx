// V6-SCR-27, route `student`: one child's progress, the parent, and the way to feedback. V6-ACT-49.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { appRole } from '../../auth/role';
import { Conversation } from '../extra/Conversation';
import type { FamilyRow } from '../../roster/families';
import { loadFamilies } from '../../roster/familiesService';
import { BottomBar } from '../../ui/v6/bars';
import { Btn, TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { named } from '../../ui/v6/named';
import { Banner, Card, Label, LinkCard, ProgressBar, Quiet, Title } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Body, Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import type { Params } from '../shell/nav';
import { seen, useReturned } from '../shell/seen';
import { getPack } from '../../curriculum';
import { Enrolment, Families, SafetyNote, can } from '../more';
import { SpellingOfChild, useSpellings } from '../names/Spelling';
import { NameRow } from './NameRow';
import { ParentSheet } from './ParentSheet';
import { childrenOf, inClassToday, progressOf, type SeenFact } from './model';
import { useCourse, useGroupFacts } from '../classes/lesson';
import { dayIn, factsOf, putInClass } from './service';
import { areasOf, forChild, knownSkills } from './taught';
import { usePeople } from './usePeople';

const PARENT = { not_invited: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], left: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], invited: ['student.invited', 'student.invited-message'], requested: ['student.asked', 'student.asked-message'], connected: ['student.connected', 'student.connected-message'], unknown: ['student.parent-unknown', 'student.parent-unknown-message'] } as const;

export function StudentScreen({ params }: { params: Params }) {
  const { t, lib } = useLook(), shell = useShell(), { academy, role, timezone, people, failed, reload } = usePeople(), owner = appRole(role) === 'Owner';
  const spelt = useSpellings(academy), today = dayIn(timezone), taught = useGroupFacts(people?.teach, people?.roster.enrolments.find(e => e.student_id === params.student && e.starts_on <= today && (!e.ends_on || e.ends_on >= today))?.batch_id ?? ''), course = useCourse(taught.course);
  const [facts, setFacts] = useState<SeenFact[] | null>(null), [family, setFamily] = useState<FamilyRow | null | undefined>(undefined), [broken, setBroken] = useState(false), [again, setAgain] = useState(0);
  const [picking, setPicking] = useState(false), [inviting, setInviting] = useState(false), [talking, setTalking] = useState(false), [busy, setBusy] = useState(false), [notSaved, setNotSaved] = useState(false), lock = useRef(false), returned = useReturned();
  const [behind, setBehind] = useState<'safety' | 'classes' | 'families' | null>(null);
  const id = params.student ?? '';
  useEffect(() => {
    let live = true; if (!academy || !id) return; setBroken(false);
    void seen.read(`facts ${academy} ${id}`, () => factsOf(academy, id), { atOnce: true }).then(f => { if (live) setFacts(f); }).catch(() => { if (live) setBroken(true); });
    void seen.read(`families ${academy}`, () => loadFamilies(academy)).then(all => { if (live) setFamily(all.find(f => f.student_id === id) ?? null); }, () => { if (live) setFamily(undefined); });
    return () => { live = false; };
  }, [academy, id, again, returned]);
  const retry = () => { reload(); setAgain(n => n + 1); };
  const kid = people && childrenOf(people.roster, today).find(k => k.id === id);
  if (failed || broken) return <Page title={kid?.name ?? t('common.students')}><ErrorCard onRetry={retry} /></Page>;
  if (!people || !spelt.settled || (kid && (!facts || (!course.pack && !course.failed)))) return <Page title={kid?.name ?? t('common.students')}><Loading /></Page>;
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

  const pack = course.pack ?? getPack('general'), progress = progressOf(facts!, areasOf(pack, forChild(taught, people.roster.students.find(s => s.id === kid.id)?.age_years)), knownSkills(pack)), counted = t('student.done-of-total-skills-growing', { done: progress.done, total: progress.total });
  const classes = people.roster.batches.filter(b => !b.archived_at), [title, words] = PARENT[family?.status ?? (owner || family === null ? 'not_invited' : 'unknown')], line = family?.status === 'connected' && !link ? 'student.connected-no-messages' as const : words; // only the owner's tap opens messages (QA-DEF-13567)
  const parent = <><Label>{t('common.parent')}</Label><Title>{t(title)}</Title><Quiet>{t(line)}</Quiet></>, saying = (opens: string) => named(t('common.parent'), t(title), t(line), opens);
  const join = async (batch: { id: string; name: string }) => {
    if (lock.current || !academy) return; lock.current = true; setBusy(true); setNotSaved(false);
    try { await putInClass(academy, batch.id, kid.id); setPicking(false); shell.toast(t('student.added-to-class', { student: kid.name, className: batch.name })); retry(); }
    catch { setNotSaved(true); } finally { lock.current = false; setBusy(false); }
  };
  const feedback = () => kid.classes.some(c => inClassToday(people.roster, c.id, today).some(k => k.id === kid.id)) ? shell.go('feedback', { student: kid.id }) : shell.toast(t(kid.classes.some(c => inClassToday(people.roster, c.id, today, true).some(k => k.id === kid.id)) ? 'student.paused-for-now' : 'student.add-to-a-class-first', { student: kid.name }));
  return <Page title={kid.name} sub={kid.classes.map(c => c.name).join(' · ') || t('students.not-in-a-class-yet')}>
    <Card><Label>{t('student.progress')}</Label><Title>{progress.headline ?? t('student.no-progress-yet')}</Title><ProgressBar share={progress.total ? progress.done / progress.total : 0} label={counted} /><Quiet>{counted}</Quiet></Card>
    {/* Only the owner may invite and approve a parent; the server refuses anyone else. */}
    {owner && family?.status !== 'connected' ? <Card label={saying(t('student.connect-parent', { student: kid.name }))} onPress={() => setInviting(true)}>{parent}</Card> : link ? <Card label={saying(t('student.messages-with', { student: kid.name }))} onPress={() => setTalking(true)}>{parent}</Card> : <Card>{parent}</Card>}
    {!kid.classes.length && owner && <Btn title={t('student.add-to-a-class')} onPress={() => classes.length ? (setNotSaved(false), setPicking(true)) : shell.go('b_schedule')} style={{ marginTop: 11 }} />}
    <Btn kind="main" title={t('student.share-feedback-for-student', { student: kid.name })} onPress={feedback} style={{ marginTop: kid.classes.length ? 11 : 0 }} />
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
    {academy && <ParentSheet visible={inviting} academy={academy} child={kid} onConnected={() => shell.toast(family?.held_count ? t('student.connected-and-delivered', { count: family.held_count }) : t('student.connected'))} onClose={() => setInviting(false)} onChanged={() => { seen.drop(`families ${academy}`); setAgain(n => n + 1); }} />}
  </Page>;
}
