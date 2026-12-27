// The manual form of "Tell us when you teach" and "Add a class" (V6.4 CHG-01, 02, 13 to 17): days, a time that is picked, a name, and what the week already holds then.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Btn, FieldBox, T, Tap } from '../../ui/v6/kit';
import { closer, useTight } from '../../ui/v6/dock';
import { useLook } from '../../ui/v6/look';
import { Card, FieldReach, Quiet } from '../../ui/v6/parts';
import { SECOND_TAP_MS } from '../../ui/v6/Sheet';
import { clashOf, clockText, timeRange, type Clash } from './clash';
import { DayRow, TimeBox, TimeRow, useTimeRow } from './TimeRow';
import { dayText } from './text';
import { draftsToSittings } from './drafts';
import { DEFAULT_NAME, type Day, type Sitting } from './week';

/** `onAdd`: true when the class is in the week now, so the form is empty again; anything else keeps what was typed. */
export function ManualForm({ week, startDay = null, toTime = false, onTyped, onAdd, say, busy = false, after = 0 }: { /** The space of the part above, which adds up with the card's own in V6.5's column. */ after?: number; /** Opened from the sheet: the keyboard goes to the time. */ toTime?: boolean; /** A name was typed that leaving would lose. */ onTyped?: (typed: boolean) => void; /** Every class the new one is compared with. */ week: readonly Sitting[]; startDay?: Day | null; onAdd: (classes: Sitting[]) => Promise<boolean>; say: (message: string) => void; busy?: boolean }) {
  const { lib, t } = useLook(), [days, setDays] = useState<Day[]>(startDay ? [startDay] : []), [at, setAt] = useState(''), [name, setName] = useState(''), added = useRef(0), tight = useTight(), time = useTimeRow(at, setAt);
  const typed = !!name.trim(); useEffect(() => { onTyped?.(typed); }, [typed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!toTime) return; const next = setTimeout(() => time.box.current?.focus(), 0); return () => clearTimeout(next); }, [toTime]); // eslint-disable-line react-hooks/exhaustive-deps -- after the sheet has given the keyboard back
  const more = (at && days.length && draftsToSittings([{ name: name.replace(/\s+/g, ' ').trim() || DEFAULT_NAME, days, start: at, end: null, place: null, chk: {} }])) || [], clash = clashOf(week, { days, start: more[0]?.start ?? '', name: more[0]?.name ?? '' }), repeat = !!clash?.repeat, full = days.length > 0 && !!at && !!name.trim();
  async function add() {
    if (Date.now() - added.current < SECOND_TAP_MS) return; // the second of two quick taps finds the form empty already (QA-DEF-13332)
    if (!days.length) return say(t('b_schedule.pick-a-day')); if (!more.length) return say(t('b_schedule.use-a-time')); if (repeat) return;
    time.close(); if (!await onAdd(more)) return;
    added.current = Date.now(); setDays([]); setAt(''); setName('');
  }
  return <Card top={closer(11, tight) + after}>
    <Quiet>{t('b_schedule.pick-days')}</Quiet>
    <DayRow days={days} onChange={setDays} />
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
      <TimeBox time={time} />
      <FieldReach by={1} grow><FieldBox showLabel={false} label={t('b_schedule.class-name')} placeholder={t('b_schedule.class-name-example')} value={name} onChangeText={setName} maxLength={100} /></FieldReach>
    </View>
    <TimeRow time={time} />
    <View testID="v6-clash" role="status" accessibilityLiveRegion="polite">{clash && <ClashBox clash={clash} onUse={free => { setAt(free); time.box.current?.focus(); }} />}</View>
    <Btn small wide kind={full && !repeat ? 'accent' : 'plain'} title={t(repeat ? 'b_schedule.already-in-week' : clash ? 'b_schedule.add-anyway' : 'b_schedule.add-this-class')} disabled={busy || repeat} onPress={() => { void add(); }} />
  </Card>;
}
function ClashBox({ clash, onUse }: { clash: Clash; onUse: (time: string) => void }) {
  const { lib, t, c } = useLook(), [open, setOpen] = useState(false), title = t('b_schedule.see-my-classes', { days: clash.days.map(d => dayText(lib, d.day)).join(', ') });
  return <View style={{ borderWidth: 1, borderColor: c.warn, backgroundColor: c.warnBox, borderRadius: 16, padding: 12, marginBottom: 10 }}>
    <T weight={700} color={c.warn}>{t(clash.repeat ? 'b_schedule.is-in-week' : 'b_schedule.teach-then')}</T>
    {clash.classes.map(x => <Quiet key={`${x.name}|${x.start}|${x.end}`}>{`${x.name} · ${x.days.map(d => dayText(lib, d)).join(' · ')} · ${timeRange(x.start, x.end)}`}</Quiet>)}
    <Tap accessibilityLabel={title} aria-expanded={open} reach={{ top: 15.8, right: 0, bottom: 10.8, left: 0 }} onPress={() => setOpen(v => !v)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, zIndex: 1 }}>
      <View aria-hidden testID="v6-marker" style={{ width: 0, height: 0, borderStyle: 'solid', borderTopWidth: 4.5, borderBottomWidth: 4.5, borderLeftWidth: 7.5, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: c.date, marginRight: 6.5, transform: [{ rotate: open ? '90deg' : '0deg' }] }} /><T size={13} weight={600} color={c.date} style={{ flexShrink: 1 }}>{title}</T></Tap>
    {open && clash.days.map(d => <View key={d.day} style={{ flexDirection: 'row', gap: 12, paddingTop: 8 }}><T size={13} weight={700} style={{ width: 32 }}>{dayText(lib, d.day)}</T><View style={{ flex: 1 }}>{d.classes.map((x, i) => <Quiet key={i} color={x.hit ? c.warn : undefined}>{`${timeRange(x.start, x.end)} · ${x.name}`}</Quiet>)}</View></View>)}
    {!!clash.free && <View style={{ marginTop: 10 }}><Btn small reach={{ top: 0, right: 6, bottom: 12, left: 6 }} title={t('b_schedule.use-instead', { time: clockText(clash.free) })} onPress={() => onUse(clash.free!)} /></View>}
  </View>;
}
