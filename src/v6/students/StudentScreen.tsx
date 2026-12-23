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
import { Card, Label, LinkCard, ProgressBar, Quiet, Title } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Body, Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import type { Params } from '../shell/nav';
import { seen, useReturned } from '../shell/seen';
import { NameRow } from './NameRow';
import { ParentSheet } from './ParentSheet';
import { childrenOf, inClassToday, progressOf, type SeenFact } from './model';
import { dayIn, factsOf, putInClass, skillsFor } from './service';
import { usePeople } from './usePeople';

const PARENT = { not_invited: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], left: ['student.not-connected-yet', 'student.invite-with-consent-we-never-message-without'], invited: ['student.invited', 'student.invited-message'], requested: ['student.asked', 'student.asked-message'], connected: ['student.connected', 'student.connected-message'], unknown: ['student.parent-unknown', 'student.parent-unknown-message'] } as const;

export function StudentScreen({ params }: { params: Params }) {
  const { t, lib, coach } = useLook(), shell = useShell(), { academy, role, timezone, people, failed, reload } = usePeople(), owner = appRole(role) === 'Owner';
  const [facts, setFacts] = useState<SeenFact[] | null>(null), [family, setFamily] = useState<FamilyRow | null | undefined>(undefined), [broken, setBroken] = useState(false), [again, setAgain] = useState(0);
  const [picking, setPicking] = useState(false), [inviting, setInviting] = useState(false), [talking, setTalking] = useState(false), [busy, setBusy] = useState(false), lock = useRef(false), returned = useReturned();
  const id = params.student ?? '';
  useEffect(() => {
    let live = true; if (!academy || !id) return; setBroken(false);
    void seen.read(`facts ${academy} ${id}`, () => factsOf(academy, id)).then(f => { if (live) setFacts(f); }).catch(() => { if (live) setBroken(true); });
    void seen.read(`families ${academy}`, () => loadFamilies(academy)).then(all => { if (live) setFamily(all.find(f => f.student_id === id) ?? null); }, () => { if (live) setFamily(undefined); });
    return () => { live = false; };
  }, [academy, id, again, returned]);
  const retry = () => { reload(); setAgain(n => n + 1); };
  const today = dayIn(timezone), kid = people && childrenOf(people.roster, today).find(k => k.id === id);
  if (failed || broken) return <Page title={kid?.name ?? t('common.students')}><ErrorCard onRetry={retry} /></Page>;
  if (!people || (kid && !facts)) return <Page title={kid?.name ?? t('common.students')}><Loading /></Page>;
  if (!kid) return <Page title={t('common.students')}><EmptyCard icon="🙂" title={t('student.not-found')} message={t('student.not-found-message')} action={t('common.students')} onPress={() => shell.tab('students')} /></Page>;

  // The family's existing conversation, opened in place as Notifications does: V6 draws none (05-DECISIONS ruling 3). The server gives it to the owner only.
  const link = owner && family?.status === 'connected' ? family.link_id : null;
  if (talking && link) return <View style={{ flex: 1 }}><TitleBar title={t('notif.messages')} onBack={() => setTalking(false)} />
    <Body><Conversation link={link} role="coach" otherName={t('notif.name-family', { name: kid.name })} timezone={timezone} /></Body><BottomBar tab="students" onTab={shell.tab} /></View>;

  const progress = progressOf(facts!, skillsFor(coach, lib)), counted = t('student.done-of-total-skills-growing', { done: progress.done, total: progress.total });
  const classes = people.roster.batches.filter(b => !b.archived_at), [title, line] = PARENT[family?.status ?? (owner || family === null ? 'not_invited' : 'unknown')];
  const parent = <><Label>{t('common.parent')}</Label><Title>{t(title)}</Title><Quiet>{t(line)}</Quiet></>;
  const join = async (batch: { id: string; name: string }) => {
    if (lock.current || !academy) return; lock.current = true; setBusy(true);
    try { await putInClass(academy, batch.id, kid.id); setPicking(false); shell.toast(t('student.added-to-class', { student: kid.name, className: batch.name })); retry(); }
    catch { shell.toast(t('student.not-saved')); } finally { lock.current = false; setBusy(false); }
  };
  const feedback = () => kid.classes.some(c => inClassToday(people.roster, c.id, today).some(k => k.id === kid.id)) ? shell.go('feedback', { student: kid.id }) : shell.toast(t('student.add-to-a-class-first', { student: kid.name }));
  return <Page title={kid.name} sub={kid.classes.map(c => c.name).join(' · ') || t('students.not-in-a-class-yet')}>
    <Card><Label>{t('student.progress')}</Label><Title>{progress.headline ?? t('student.no-progress-yet')}</Title><ProgressBar share={progress.total ? progress.done / progress.total : 0} label={counted} /><Quiet>{counted}</Quiet></Card>
    {/* Only the owner may invite and approve a parent; the server refuses anyone else. */}
    {owner && family?.status !== 'connected' ? <Card label={t('student.connect-parent', { student: kid.name })} onPress={() => setInviting(true)}>{parent}</Card> : link ? <Card label={t('student.messages-with', { student: kid.name })} onPress={() => setTalking(true)}>{parent}</Card> : <Card>{parent}</Card>}
    {!kid.classes.length && owner && <Btn title={t('student.add-to-a-class')} onPress={() => classes.length ? setPicking(true) : shell.go('b_schedule')} style={{ marginTop: 11 }} />}
    <Btn kind="main" title={t('student.share-feedback-for-student', { student: kid.name })} onPress={feedback} style={{ marginTop: kid.classes.length ? 11 : 0 }} />
    {/* The database lets the owner, and a coach of a class the child is in, correct a name. */}
    {(owner || (appRole(role) === 'Coach' && kid.classes.length > 0)) && <NameRow child={kid} onChanged={retry} />}
    <Sheet visible={picking} title={t('student.choose-a-class')} onClose={() => { if (!busy) setPicking(false); }}>
      {classes.map(b => <LinkCard key={b.id} title={b.name} onPress={() => { void join(b); }} />)}
      <Btn title={t('student.a-new-class')} disabled={busy} onPress={() => { setPicking(false); shell.go('b_schedule'); }} style={{ marginTop: 14 }} />
    </Sheet>
    {academy && <ParentSheet visible={inviting} academy={academy} child={kid} onClose={() => setInviting(false)} onChanged={() => setAgain(n => n + 1)} />}
  </Page>;
}
