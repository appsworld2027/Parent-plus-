// The line at the top of a V6 screen about the connection. V6's own sentence promises that changes sync later, so it shows only while something really waits,
// and never where a tap reaches a parent: that needs the coach, online;
// and only where it outlives the page: on the production website it says to keep the page open instead (README.md).
import React, { useContext } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { useLook } from '../../ui/v6/look';
import { MessageCard } from '../../ui/v6/parts';
import { OfflineBanner, ScreenFailed } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { problem } from '../classes/problem';
import { refusal } from '../record/recordings/refusal';
import { useShell } from '../shell/context';
import { useMoves } from '../shell/moved';
import { useLostRead } from '../shell/seen';
import type { RouteName } from '../shell/routes';
import type { CaptureData } from './capture';
import { outbox, perTab } from './live';
import type { Item } from './outbox';
import { refusedReview, type ReviewData } from './review';
import type { StudentsData } from './students';
import { useOutbox } from './useOutbox';

const TO_PARENTS: readonly (RouteName | null)[] = ['review', 'cancel', 'fees', 'inbox'];
export function OutboxNotice() {
  const { t } = useLook(), online = useOnline(), empty = !!useContext(ScreenFailed).state, before = useLostRead(), lost = before && !empty /* a screen that loads or could not load shows nothing from before */, { waiting, stuck, refused } = useOutbox(), shell = useShell(), academy = useAuth().academy?.id, waits = waiting > 0 && (!online || stuck), parents = TO_PARENTS.includes(shell.route);
  // Only for the academy that is open: another one's class cannot be shown here. The screen that puts it right shows it itself; it counts as told there, not on the tap that leads to it.
  const at = (i: Item) => (i.kind === 'students' ? shell.route === 'addstudents' : (i.kind === 'attendance' && shell.route === 'attendance' && shell.params.session === i.key) || (i.kind === 'capture' && shell.route === 'rec1' && shell.params.id === i.key));
  const no = refused.find(i => i.academy === academy && !at(i));
  useMoves(`${online ? (!waits && !lost ? '' : waits ? 'waits' : 'lost') : waits ? 'offline waits' : 'offline'} ${no ? `${no.kind} ${no.key}` : ''}`);
  return <>
    {/* "Offline" only when the phone itself says so: a server that does not answer is not the coach's connection (QA-DEF-13506). */}
    {online ? (waits || lost) && <OfflineBanner>{t(!waits ? 'outbox.no-answer' : parents ? 'outbox.waits-parents' : perTab ? 'outbox.waits-open' : 'outbox.waits')}</OfflineBanner>
      : waits && !parents && !perTab ? <OfflineBanner /> : <OfflineBanner>{t(parents ? 'outbox.offline-parents' : waits ? 'outbox.offline-open' : 'outbox.offline')}</OfflineBanner>}
    {no && <View testID="v6-refused"><Refused item={no} /></View>}
  </>;
}
/** The same line where the app itself cannot open ("Let's reconnect"): what waits is not lost (QA-DEF-13584). */
export function WaitsLine() {
  const { t } = useLook(), online = useOnline(); if (!useOutbox().waiting) return null;
  return <View style={{ marginBottom: 8 }}>{online ? <OfflineBanner>{t(perTab ? 'outbox.waits-open' : 'outbox.waits')}</OfflineBanner> : perTab ? <OfflineBanner>{t('outbox.offline-open')}</OfflineBanner> : <OfflineBanner />}</View>;
}
function Refused({ item }: { item: Item }) {
  const { t } = useLook(), shell = useShell(), { go, route, params } = shell, here = route === 'prep' && params.session === item.key;
  const card = (title: string, message: string, action: string, onPress: () => void) => <MessageCard alert icon="⚠️" title={title} message={message} action={action} onPress={onPress} />;
  if (item.kind === 'plan') return card(t('outbox.plan-refused'), t('outbox.plan-refused-message'), t(here ? 'outbox.ok' : 'outbox.open-my-plan'), () => { if (here) void outbox.told(item.id); else go('prep', { session: item.key }); });
  if (item.kind === 'review') {
    // The sheet brings the words back, on top of what is saved now; saving or discarding them there takes them out of the queue.
    const { hint, review, shown } = item.data as ReviewData; return card(t('review.refused'), t(refusedReview(hint)), t('review.open-review'), () => shell.review({ class: { sessionId: review.session, batchId: shown.batch } }));
  }
  // The words of a recording are still here; its own page says why and what can be done (V6.6-CHG-41).
  if (item.kind === 'capture') return card(t('rec1.refused'), t(refusal((item.data as CaptureData).hint ?? '')), t('rec1.open'), () => go('rec1', { id: item.key }));
  if (item.kind === 'students') {
    const { kids, batch } = item.data as StudentsData;
    if (!kids.length) return card(t('addstudents.owner-adds'), t('addstudents.owner-adds-message'), t('outbox.ok'), () => { void outbox.drop(item.id); });
    return card(t('outbox.students-refused'), t('outbox.students-refused-message'), t('outbox.see-the-names'), () => go('addstudents', batch ? { batch } : {}));
  }
  return card(t('outbox.attendance-refused'), t(problem({ code: item.refused })), t('outbox.open-attendance'), () => go('attendance', { session: item.key }));
}
