// V6-SCR-61, route `crec` (V6.6-CHG-38): the kept lines of one class date, each with its source. `session`: the class date; `batch`: its class, when known.
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import type { AppTextKey } from '../../../library';
import type { ClassMemoryRow, Pace } from '../../../contracts/classReview';
import { Btn, Tap, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Card, Initial, Label, Quiet, Space, Together } from '../../../ui/v6/parts';
import { ErrorCard, Loading } from '../../../ui/v6/states';
import { refusalOf, useKept } from '../../outbox';
import { useShell } from '../../shell/context';
import { Page } from '../../shell/Frame';
import type { V6Screen } from '../../shell/lane';
import { AIM, NoteLine, aimWords, clock, memoryChanged, ownRow, useMemory, type ClassDay, type MemoryNote } from '..';
import { deleteReview } from '../service';
import { byChild } from './model';
import { NothingYet, useDay } from './parts';
import { useThere, type There } from './service';

const paceKey = (p: Pace): AppTextKey => (p === 'short' ? 'crec.short' : p === 'long' ? 'crec.long' : 'crec.right');
export const SavedReview: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), academy = useAuth().academy?.id ?? '', { days, rows, children, failed, again } = useMemory(params.batch ?? null), date = useDay(), there = useThere(academy, params.session), waits = useKept('review', params.session ?? '');
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), lock = useRef(false), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null), empty = t('crec.class-review');
  if (failed) return <Page title={empty}><ErrorCard onRetry={again} /></Page>;
  if (!days) return <Page title={empty}><Loading /></Page>;
  const day = days.find(d => d.session === params.session); if (!day) return <Page title={empty}><NothingYet title={t('chist.no-reviews-yet')} message={t('crec.see-class-to-review')} /></Page>;
  const own = ownRow(rows, day.session), review = own?.review ?? day.reviews[0] ?? null, waiting = own ? !own.review : !day.reviewed, of = (section: MemoryNote['section']) => day.notes.filter(n => n.section === section), forClass = of('class'), kids = byChild(day), you = of('you'), next = of('next');
  const remove = async () => {
    if (lock.current || !own?.review) return; lock.current = true; setBusy(true);
    try { const { pictures } = await deleteReview(own.review.id); memoryChanged(); shell.toast(pictures ? t(pictures === 1 ? 'crec.deleted-picture' : 'crec.deleted-pictures', { count: pictures }) : t('crec.deleted'), pictures ? 6000 : undefined); shell.back(); }
    catch (e) { if ((e as { hint?: string }).hint === 'deleted') { memoryChanged(); shell.toast(t('crec.deleted')); shell.back(); return; } const no = refusalOf(e); shell.toast(t(no ? 'crec.refused' : 'crec.not-deleted')); if (no) memoryChanged(); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Page title={date.long(day.startsAt)} sub={day.className} scrollRef={scroll}>
    {waiting && own && <><Card next><T weight={700}>{t('memory.not-reviewed-yet')}</T><Quiet>{t('crec.moments-wait')}</Quiet><Space /><Btn kind="main" title={t('crec.review-this-class')} onPress={() => shell.review({ class: { sessionId: day.session, batchId: day.batch } })} /></Card><Space high={11} /></>}
    <From row={own?.review ? own : rows.find(r => r.session_id === day.session && r.review) ?? null} waiting={!review} there={there} />
    {(!!review?.aim || !!review?.pace || forClass.length > 0) && <Card><Label>{t('memory.the-class')}</Label>
      {review?.aim && <><T weight={700} style={{ marginTop: 8 }}>{`${AIM[review.aim]} ${aimWords(review.aim, t)}`}</T>{!!review.topic && <Quiet>{review.topic}</Quiet>}</>}
      {review?.pace && <Quiet>{t(paceKey(review.pace))}</Quiet>}<Lines notes={forClass} /></Card>}
    {kids.length > 0 && <Card><Label>{t('crec.students')}</Label>{kids.map((k, i) => <React.Fragment key={k.id}><Child name={k.name} onPress={children.some(c => c.id === k.id && !c.left) ? () => shell.go('student', { student: k.id }) : undefined} /><Lines notes={k.notes} within={i < kids.length - 1} /></React.Fragment>)}</Card>}
    {you.length > 0 && <Card><Label>{t('crec.only-you')}</Label><Lines notes={you} /></Card>}
    {next.length > 0 && <Card><Label>{t('crec.next-class')}</Label><Lines notes={next} /></Card>}
    {own?.review && <Card><Label>{t('crec.originals')}</Label><Quiet style={{ marginTop: 4 }}>{t('crec.not-kept')}</Quiet></Card>}
    {own?.review && (waits ? <Quiet style={{ marginTop: 11 }}>{t('crec.waits')}</Quiet> : asking ? <Card style={{ marginBottom: 11 }}><T weight={700}>{t('crec.delete-title')}</T><Quiet>{t('crec.delete-message')}</Quiet><Together style={{ marginTop: 10 }}><Btn small title={t('crec.delete-review')} disabled={busy} onPress={() => { void remove(); }} /><Btn small kind="main" title={t('crec.keep-it')} disabled={busy} onPress={() => setAsking(false)} /></Together></Card>
      : <Btn kind="ghost" title={t('crec.delete-this-review')} onPress={() => { setAsking(true); setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 50); }} style={{ marginTop: 11 }} />)}
  </Page>;
};
const Lines = ({ notes, within = false }: { notes: ClassDay['notes']; /** More children follow in the same card. */ within?: boolean }) => <>{notes.map((n, i) => <NoteLine key={n.id} note={n} last={!within && i === notes.length - 1} />)}</>;
function Child({ name, onPress }: { name: string; onPress?: () => void }) {
  const row = { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 12, zIndex: 1 /* its reach lies over the space of the line under it */ } as const, inside = <><Initial name={name} size={28} text={13} /><T weight={700} style={{ flex: 1 }}>{name}</T>{!!onPress && <T>›</T>}</>;
  return onPress ? <Tap reach={{ top: 8, right: 0, bottom: 8, left: 0 }} onPress={onPress} style={row}>{inside}</Tap> : <View style={row}>{inside}</View>;
}
/** Where the review came from, and who was there. The review of another coach says whose it is: an owner reads it (V6-R-85 keeps "You" out of it). */
function From({ row, waiting, there }: { row: ClassMemoryRow | null; waiting: boolean; there: There | null }) {
  const { t } = useLook(), r = row?.review;
  const from = waiting || !r ? '' : !row.mine ? (row.coach_name ? t('crec.reviewed-by', { coach: row.coach_name }) : t('crec.reviewed-by-coach')) : r.mode === 'voice' ? (r.seconds ? t('crec.from-voice', { time: clock(r.seconds) }) : t('crec.from-recording')) : t(r.mode === 'file' ? 'crec.from-file' : r.mode === 'write' ? 'crec.from-write' : 'crec.from-taps');
  const line = [from, there ? [t('crec.here', { count: there.here }), ...(there.away ? [t('crec.away', { count: there.away })] : [])].join(', ') : ''].filter(Boolean).join(' · '); return line ? <Quiet>{line}</Quiet> : null;
}
