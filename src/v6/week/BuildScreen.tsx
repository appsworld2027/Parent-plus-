// V6-SCR-07 Building your space. Four ticks 0.7 s apart, the button at 3 s, and every tick is true: it lights when that thing exists.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Btn, T } from '../../ui/v6/kit';
import { Appear, Light, STEP_MS } from '../../ui/v6/motion';
import { Banner, LaterLink, MessageCard } from '../../ui/v6/parts';
import { Page } from '../shell/Frame';
import { useLook } from '../../ui/v6/look';
import type { SaveResult } from './save';

export const TICK_MS = 700, BUTTON_MS = 3000;
export type Jobs = {
  /** The coach's private page draft. Left out for a coach who joined an academy: the page is the academy's (QA-DEF-13346). */ page?(): Promise<unknown>;
  /** Real batches and weekly classes. */ week(): Promise<SaveResult>;
  /** The plan for the next class can be shown. */ plan(): Promise<boolean>;
};

export function BuildScreen({ jobs, onReady, onLater, onBack }: { jobs: Jobs; /** V6.4: to the classes that are being made. */ onBack?: () => void; onReady: () => void; onLater: () => void }) {
  const { lib, c, coach } = useLook(), first = coach.name;
  const [shown, setShown] = useState(0), [late, setLate] = useState(false);
  const [page, setPage] = useState(false), [saved, setSaved] = useState<SaveResult | null>(null), [plan, setPlan] = useState(false);
  const [settled, setSettled] = useState(false), [failed, setFailed] = useState(false);
  const run = useRef(jobs); run.current = jobs;
  const live = useRef(true);
  const build = useCallback(async () => {
    setSettled(false); setFailed(false);
    const [p, w] = await Promise.allSettled([run.current.page?.(), run.current.week()]);
    const good = w.status === 'fulfilled' && w.value.failed === 0 ? w.value : null;
    const planned = good ? await run.current.plan().catch(() => false) : false;
    if (!live.current) return;
    setPage(p.status === 'fulfilled'); setSaved(good); setPlan(planned); setFailed(!good || p.status !== 'fulfilled'); setSettled(true);
  }, []);
  useEffect(() => {
    live.current = true; void build();
    const timers = [0, 1, 2, 3].map(i => setTimeout(() => setShown(i + 1), i * TICK_MS));
    timers.push(setTimeout(() => setLate(true), BUTTON_MS));
    return () => { live.current = false; timers.forEach(clearTimeout); };
  }, [build]);
  const counts = saved ?? { classes: 0, sessions: 0 };
  const off = saved?.holiday ?? [], none = !!off.length && !counts.sessions; // holidays on every date (QA-DEF-14992)
  const waiting = !jobs.page && !!saved && counts.classes === 0; // a coach whose academy has given them no class yet (QA-DEF-13486)
  const steps: [boolean, string][] = [
    ...(jobs.page ? [[page, lib.text('build.drafted-your-own-page-for-parents')] as [boolean, string]] : []),
    [!!saved && !none, waiting ? lib.text('a_assigned.none-yet') : saved && !none ? lib.text(counts.classes === 1 ? (counts.sessions === 1 ? 'build.created-one-session' : 'build.created-one-class') : 'build.created-classes-and-sessions', { classes: counts.classes, sessions: counts.sessions }) : lib.text('common.your-week')],
    // No class yet: there is no next one to plan for (QA-DEF-13548), and nothing to observe.
    ...(waiting ? [] : [[plan && !none, lib.text('build.prepared-your-plan-for-the-next-class')] as [boolean, string]]),
    // Observations are worked out from the saved week itself, so they exist as soon as it does.
    ...(waiting ? [] : [[!!saved && counts.sessions > 0, lib.text('build.found-a-few-smart-observations-for-your-week')] as [boolean, string]]),
  ];
  return <Page onBack={onBack} backName={lib.text('build.back-to-classes')} paddingTop={14}>
    <T size={14} weight={600} color={c.muted}>{lib.text('build.one-moment', { name: first })}</T>
    <T accessibilityRole="header" aria-level={1} size={30} weight={700} line={1.1} track={-0.03} style={{ marginTop: 4, marginBottom: 18 }}>{lib.text('build.building-your-coaching-space')}</T>
    <View accessibilityLiveRegion="polite">{steps.map(([exists, text], i) => { const done = exists && i < shown;
      return <Light key={i} on={done} testID={`v6-tick-${i}`} aria-busy={!done} accessibilityState={{ checked: done }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T size={14} weight={800} color={c.onGood}>✓</T></View>
        <T size={14} style={{ flex: 1 }}>{text}</T>
      </Light>; })}</View>
    {settled && off.length > 0 && <Banner>{lib.text('build.all-holidays', { classes: [...new Set(off.map(s => s.name))].join(', ') })}</Banner>}
    {settled && failed && !saved && <><MessageCard alert icon="⚠️" title={lib.text('build.could-not-save')} message={lib.text('build.not-saved')} action={lib.text('build.try-again')} onPress={() => { void build(); }} />
      <LaterLink title={lib.text('b_schedule.i-ll-add-this-later')} onPress={onLater} /></>}
    {/* The classes are safe; only the page draft is missing. */}
    {settled && failed && !!saved && <><Banner>{lib.text('build.page-not-drafted')}</Banner><Btn title={lib.text('build.try-again')} onPress={() => { void build(); }} /></>}
    {late && settled && !!saved && <Appear ms={STEP_MS} style={{ marginTop: 22 }}><Btn kind="main" title={lib.text('build.your-profile-is-ready')} onPress={onReady} /></Appear>}
  </Page>;
}
