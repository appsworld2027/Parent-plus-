// V6-SCR-50 Notifications, route `notif`: what waits, or "All caught up". An owner also sees an urgent support case here: V6 has no other place for it (05-DECISIONS ruling 3).
import { feedbackForms } from '../students/forms';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { sharingEntitlements, type ShareRole } from '../../sharing';
import { Conversation } from '../extra/Conversation';
import type { InboxRow } from '../../messages/inbox';
import { BottomBar } from '../../ui/v6/bars';
import { TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { markOwnerNoticeRead } from '../../today/ownerNotices';
import { Body, Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import { localParts } from '../../classes/model';
import { putOff, putOffBare } from '../today/putOff';
import { useRead } from './notifRead';
import { classWhen } from '../../classes/scheduleNotice';
import { offRead } from './offRead';
import { anythingWaits, loadWaiting } from './notifWaiting';

export function Notif() {
  const { t } = useLook(), shell = useShell(), { academy, session } = useAuth(), user = session?.user.id ?? '';
  // "Not yet. Remind me later" on the welcome back opens this page: what was put off waits here until the next opening or the next day, when Today asks again. No red dot for it: "We won't nag".
  const day = academy ? localParts(new Date().toISOString(), academy.timezone).date : '', later = !!academy && putOff.has(user, academy.id, day), bare = !!academy && putOffBare.has(user, academy.id, day), owns = appRole(academy) === 'Owner';
  const { value: w, failed, stale, reload } = useRead(academy?.id ?? '', async () => academy ? loadWaiting(academy.id, appRole(academy) === 'Owner', undefined, sharingEntitlements(academy.role as ShareRole).identityAssets, off => offRead.fresh(user, off), () => feedbackForms.waiting(user, academy.id)) : { updates: 0, enquiries: 0, joins: 0, urgent: [], messages: [], connects: [], saved: [], returned: [], roles: [], page: null, off: [], news: 0 }, 'waiting');
  const [thread, setThread] = useState<InboxRow | null>(null); // the existing conversation, opened in place: V6 draws none (05-DECISIONS ruling 3)
  // Read here once, a cancelled class no longer lights the bell; its line stays until the class would have begun.
  const waits = w ? anythingWaits({ ...w, news: 0 }) : null, off = w?.off ?? [], lines = waits || off.length > 0;
  useEffect(() => { if (w && !stale) offRead.read(user, off); }, [w, stale, user]); // eslint-disable-line react-hooks/exhaustive-deps -- `off` is part of `w`
  useEffect(() => { if (waits !== null) shell.setWaiting(waits); }, [waits]); // eslint-disable-line react-hooks/exhaustive-deps -- the bell follows what waits
  if (thread) {
    const family = t('notif.name-family', { name: thread.student_name });
    return <View style={{ flex: 1 }}><TitleBar title={t('notif.messages')} onBack={() => { setThread(null); reload(); }} />
      <Body><Conversation student={thread.student_id} link={thread.link_id} role="coach" onLost={how => shell.toast(t(how === 'lost' ? 'conversation.lost-after-leaving' : 'conversation.unknown-after-leaving', { name: family }), 8000)} otherName={family} timezone={academy?.timezone ?? 'Asia/Kolkata'} ended={!thread.thread_open} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>;
  }
  const row = (key: string, words: string, onPress: () => void) => <Card key={key} onPress={onPress}><Title>{words}</Title></Card>;
  return <Page title={t('common.notifications')}>
    {failed || (stale && !lines) ? <ErrorCard onRetry={reload} /> : !w ? <Loading /> : lines || (later && (!bare || owns)) ? <>
      {w.urgent.map(n => row(n.id, t('notif.urgent-case', { reference: n.reference }), () => { void markOwnerNoticeRead(undefined, n.id); shell.go('settings', { part: 'support' }); }))}
      {w.messages.map(m => row(m.link_id, t('notif.new-message-from', { name: m.student_name }), () => setThread(m)))}
      {w.connects.map(q => row(q.id, t('notif.parent-asks-to-connect', { name: q.name }), () => shell.go('student', { student: q.student, to: 'parent' })))}
      {w.saved.length > 0 && row('saved', w.saved.length === 1 ? t('notif.one-message-to-approve') : t('notif.count-messages-to-approve', { count: w.saved.length }), () => shell.go('review', { saved: w.saved[0].id }))}
      {w.returned.length > 0 && row('returned', w.returned.length === 1 ? t('notif.one-message-not-sent') : t('notif.count-messages-not-sent', { count: w.returned.length }), () => shell.go('review', { returned: w.returned[0].id }))}
      {([['off', off.filter(c => !c.on), 'notif.one-class-cancelled', 'notif.count-classes-cancelled'], ['on', off.filter(c => c.on), 'notif.one-class-changed', 'notif.count-classes-changed']] as const).map(([key, all, one, many]) => all.length > 0 && row(key, all.length === 1 ? t(one, { name: all[0].name, when: classWhen(all[0].at, academy?.timezone ?? 'Asia/Kolkata') }) : t(many, { count: all.length }), () => shell.tab('classes')))}
      {w.updates > 0 && row('updates', w.updates === 1 ? t('notif.one-update-needs-approval') : t('notif.count-updates-need-approval', { count: w.updates }), () => shell.go('review'))}
      {!!w.page && row('page', t(w.page === 'off' ? 'notif.page-went-off' : 'notif.taken-off-your-page'), () => shell.go('page'))}
      {w.enquiries > 0 && row('enquiries', t('notif.new-enquiry-from-your-page'), () => shell.go('inbox'))}
      {w.joins > 0 && row('joins', w.joins === 1 ? t('notif.one-coach-asks-to-join') : t('notif.count-coaches-ask-to-join', { count: w.joins }), () => shell.go('academy'))}
      {w.roles.map(q => row(q.id, t('notif.asks-to-change-role', { name: q.name }), () => shell.go('academy', { part: 'staff' })))}
      {later && (!bare ? <Card onPress={() => shell.go('plan')}><Title>{t('today.pick-up-with-your-next-class')}</Title><Quiet>{t('today.your-plan-is-ready-when-you-are')}</Quiet></Card>
        : owns && <Card onPress={() => shell.go('b_schedule')}><Title>{t('today.tell-us-when-you-teach')}</Title><Quiet>{t('today.voice-photo-text-or-manual')}</Quiet></Card>)}
    </> : <EmptyCard icon="🔔" title={t('notif.all-caught-up')} message={t('notif.nothing-needs-you-right-now')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} />}
  </Page>;
}
