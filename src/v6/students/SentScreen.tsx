// V6-SCR-30, route `sent`: said once after an approved message, with the week's rhythm and what the parent sees.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Label, Quiet, RhythmCard, Title } from '../../ui/v6/parts';
import { Confetti } from '../../ui/v6/states';
import { batchNames } from '../../staff/staffBatches';
import { FullScreen } from '../shell/Frame';
import { useShell } from '../shell/context';
import { seen } from '../shell/seen';
import type { Params } from '../shell/nav';
import { loadTodayRows } from '../today/load';
import { buildToday, todayKey, type Rhythm, type TodayRows } from '../today/model';
import { classesThisWeek } from './model';
import { feedbackSince, waitingFor, waitingKnown } from './service';

export function SentScreen({ params }: { params: Params }) {
  const { t, lib, coach } = useLook(), { go, tab } = useShell(), auth = useAuth(), academy = auth.academy?.id, userId = auth.session?.user.id ?? '', timezone = auth.academy?.timezone ?? 'Asia/Kolkata', kids = params.kids ?? '';
  // The message is sent whatever these reads do: this screen never waits for one, and a failed one only leaves its line out.
  // What Home and Review read before stands here at once and is only renewed, so nothing moves under the coach's finger: whether the rhythm is here is settled at the start, and the first line has its room.
  const [known] = useState(() => { const rows = academy ? seen.peek<TodayRows>(todayKey(academy, timezone), { outdated: true }) : undefined; return rows ? buildToday(rows, new Date()).rhythm : null; });
  const [classes, setClasses] = useState(0), [rhythm, setRhythm] = useState<Rhythm | null>(known), [held, setHeld] = useState(() => (academy && kids ? waitingKnown(academy, kids.split(',')) : 0));
  useEffect(() => {
    let live = true; if (!academy) return; const now = new Date();
    const today = loadTodayRows({ academyId: academy, userId, timezone, batchNames });
    void feedbackSince(academy, new Date(now.getTime() - 8 * 86_400_000)).then(async r => { const plan = await today.then(x => x.sessions, () => []); if (live) setClasses(classesThisWeek(r, now, timezone, plan)); }).catch(() => undefined);
    void today.then(r => { const next = buildToday(r, now).rhythm; if (live && (!known || known.weeks >= 2 === next.weeks >= 2)) setRhythm(next); }).catch(() => undefined);
    if (kids) void waitingFor(academy, kids.split(',')).then(n => { if (live) setHeld(n); });
    return () => { live = false; };
  }, [academy, userId, timezone, kids, known]);
  return <View style={{ flex: 1 }}><FullScreen paddingTop={30}>
    <View style={{ alignItems: 'center', paddingTop: 30, paddingBottom: 10 }}><T size={54} aria-hidden>✅</T>
      <T accessibilityRole="header" size={30} weight={700} track={-0.03} style={{ marginVertical: 8, textAlign: 'center' }}>{lib.toneText('feedback.sent', { name: coach.name })}</T>
      {classes > 0 ? <Quiet center>{classes === 1 ? t('sent.feedback-from-one-class') : t('sent.feedback-from-count-classes', { count: classes })}</Quiet> : <View testID="v6-sent-room" aria-hidden style={{ opacity: 0 }}><Quiet center>{t('sent.feedback-from-one-class')}</Quiet></View>}
      {held > 0 && <Quiet center style={{ marginTop: 6 }}>{held === 1 ? t('sent.one-held') : t('sent.count-held', { count: held })}</Quiet>}</View>
    {rhythm && <RhythmCard weeks={rhythm.weeks} done={rhythm.done} planned={rhythm.planned} days={rhythm.days.map(d => (d === 'due' ? 'planned' : d === 'none' ? 'free' : d))} />}
    <Card onPress={() => go('par_update', params.message ? { message: params.message } : {})}><Label>{t('sent.see-what-the-parent-sees')}</Label><Title>{t('sent.parent-plus-view')}</Title></Card>
    <Btn kind="main" title={t('common.back-to-today')} onPress={() => tab('today')} style={{ marginTop: 11 }} />
  </FullScreen><Confetti /></View>;
}
