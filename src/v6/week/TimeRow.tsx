// The one way a class time is set (V6-R-61, 62): a box that opens a row with the hour, the minutes in fives and AM or PM. Used in the manual form and in the class sheet.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { FieldReach, ListBox, PickBox } from '../../ui/v6/parts';
import { SHEET, useBack } from '../../ui/v6/back';
import { useLook } from '../../ui/v6/look';
import { clockText, pickTime } from './clash';
import { DAYS, type Day } from './week';
import { dayText } from './text';

const WEB = Platform.OS === 'web';
const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
type Box = { focus: () => void };
/** A browser sends the click of a finger a moment after it is up; without a click by then there is none. */
const CLICK_MS = 400;
const node = (x: unknown) => x as HTMLElement | null;

/** What the box and its row share. `onPick` gets "HH:MM". */
export function useTimeRow(value: string, onPick: (time: string) => void) {
  const [open, setOpen] = useState(false), box = useRef<Box | null>(null), row = useRef<React.ComponentRef<typeof View>>(null);
  const close = (back = false) => { setOpen(false); if (back) box.current?.focus(); };
  const toggle = () => { if (open) return close(true); if (!value) onPick(pickTime('', 'open', '')); setOpen(true); };
  useBack(SHEET, open ? () => close(true) : undefined);
  // It closes as soon as the keyboard is somewhere else, or a press somewhere else has ended, and keeps what was picked (V6-R-62). Not while the finger is still down: the button under it would move away and the press be lost (QA-DEF-14983). Escape closes only the row, not the sheet it may stand in.
  useEffect(() => {
    if (!open || !WEB) return;
    node(row.current)?.scrollIntoView?.({ block: 'nearest' });
    let pressing = false, later: ReturnType<typeof setTimeout> | undefined; const after = (ms: number) => { clearTimeout(later); later = setTimeout(() => setOpen(false), ms); };
    const elsewhere = (e: Event) => { const at = e.target as Node; return !node(row.current)?.contains(at) && at !== box.current as unknown && (at as Element).closest?.('label')?.control !== box.current as unknown; };
    const down = (e: Event) => { clearTimeout(later); pressing = elsewhere(e); }, up = () => { if (pressing) after(CLICK_MS); }, click = () => { if (pressing) after(0); }, cancel = () => { if (pressing) setOpen(false); };
    const focus = (e: Event) => { if (!pressing && elsewhere(e)) setOpen(false); }, key = () => { pressing = false; };
    const all = [['pointerdown', down], ['pointerup', up], ['pointercancel', cancel], ['click', click], ['focusin', focus], ['keydown', key]] as const;
    const escape = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.stopPropagation(); close(true); };
    all.forEach(([what, on]) => document.addEventListener(what, on, true)); document.addEventListener('keyup', escape, true);
    return () => { clearTimeout(later); all.forEach(([what, on]) => document.removeEventListener(what, on, true)); document.removeEventListener('keyup', escape, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- only while it is open
  return { value, onPick, open, box, row, toggle, close };
}
type Row = ReturnType<typeof useTimeRow>;

/** The box: it shows the time, and a tap opens the row. Nobody types in it. */
export function TimeBox({ time, small = false }: { time: Row; /** In the sheet's smaller words. */ small?: boolean }) {
  const { t, c } = useLook(), shown = time.value && clockText(time.value), shape: ViewStyle = { width: 92, height: small ? 41.5 : 43.6, borderWidth: 1, borderRadius: 14, borderColor: !WEB && time.open ? c.main : c.line, backgroundColor: c.field, paddingHorizontal: 10, justifyContent: 'center' };
  if (!WEB) return <Pressable ref={time.box as never} accessibilityRole="button" accessibilityLabel={shown ? t('b_schedule.time-opens-now', { time: shown }) : t('b_schedule.time-opens')} accessibilityState={{ expanded: time.open }} onPress={time.toggle} style={shape}><T color={shown ? c.ink : c.placeholder}>{shown || t('b_schedule.time-box')}</T></Pressable>;
  const web = { readOnly: true, 'aria-haspopup': true, 'aria-expanded': time.open, onClick: time.toggle, onKeyPress: (e: { key: string; preventDefault: () => void }) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); time.toggle(); } } as object;
  return <FieldReach by={small ? 2 : 1}><PickBox size={small ? 12.5 : 14} ref={time.box as never} accessibilityLabel={t('b_schedule.time-opens')} placeholder={t('b_schedule.time-box')} value={shown} {...web} style={shape} /></FieldReach>;
}
/** V6's own list boxes in a browser. A phone's app shows the values themselves under the row's button. */
function Choice({ label, values, value, onChange }: { label: string; values: readonly string[]; value: string; onChange: (v: string) => void }) {
  const { c } = useLook(), [open, setOpen] = useState(false);
  if (WEB) return <ListBox label={label} values={values} value={value} onChange={onChange} />;
  const chip = { borderWidth: 1, borderColor: c.line, borderRadius: 10, backgroundColor: c.list, minHeight: 36, minWidth: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 } as const;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flexShrink: 1 }}>{open ? values.map(v => <Tap key={v} reach={{ top: 4, right: 2, bottom: 4, left: 2 }} accessibilityLabel={`${label} ${v}`} onPress={() => { onChange(v); setOpen(false); }} style={chip}><T>{v}</T></Tap>)
    : <Tap reach={{ top: 4, right: 2, bottom: 4, left: 2 }} accessibilityLabel={`${label} ${value}`} accessibilityState={{ expanded: false }} onPress={() => setOpen(true)} style={chip}><T>{value}</T></Tap>}</View>;
}
export function TimeRow({ time, top = 0, bottom = 10, roomy = 12 }: { time: Row; top?: number; bottom?: number; /** Beside the words AM and PM. */ roomy?: number }) {
  const { t, c } = useLook(); if (!time.open || !time.value) return null;
  const [h, m] = time.value.split(':'), pm = Number(h) >= 12;
  return <View ref={time.row} role="group" accessibilityLabel={t('b_schedule.pick-a-time')} style={{ flexDirection: 'row', flexWrap: WEB ? 'nowrap' : 'wrap', alignSelf: 'flex-start', maxWidth: '100%', alignItems: 'center', gap: 6, marginTop: top, marginBottom: bottom, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: c.line, borderRadius: 12 }}>
    <Choice label={t('b_schedule.hour')} values={HOURS} value={String(Number(h) % 12 || 12)} onChange={v => time.onPick(pickTime(time.value, 'hour', v))} /><T aria-hidden>:</T>
    <Choice label={t('b_schedule.minutes')} values={MINUTES} value={m} onChange={v => time.onPick(pickTime(time.value, 'minutes', v))} />
    {([['AM', 'b_schedule.am'], ['PM', 'b_schedule.pm']] as const).map(([x, word]) => <Plate key={x} title={t(word)} on={pm === (x === 'PM')} onPress={() => time.onPick(pickTime(time.value, 'half', x))} style={{ minWidth: 44, paddingVertical: 7, paddingHorizontal: roomy }} />)}
  </View>;
}
/** A chip without the space V6's lists of chips have around them. */
function Plate({ title, on, onPress, style }: { title: string; on: boolean; onPress: () => void; style: ViewStyle }) {
  const { c } = useLook(); return <Tap reach={{ top: 5.5, right: 2, bottom: 5.5, left: 2 }} aria-pressed={on} accessibilityLabel={title} onPress={onPress} style={{ minWidth: 0, minHeight: 33.5, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip, ...style }}><T size={12.5} weight={600} color={on ? c.onAccent : c.ink} numberOfLines={1}>{title}</T></Tap>;
}
/** The seven days beside each other, whatever the phone's width. */
export function DayRow({ days, onChange, top = 6, high = 7 }: { days: readonly Day[]; onChange: (days: Day[]) => void; top?: number; high?: number }) {
  const { lib, t } = useLook();
  return <View role="group" accessibilityLabel={t('cap.days-label')} style={{ flexDirection: 'row', gap: 4, marginTop: top }}>{DAYS.map(d => <Plate key={d} title={dayText(lib, d)} on={days.includes(d)} onPress={() => onChange(DAYS.filter(x => x === d ? !days.includes(d) : days.includes(x)))} style={{ flex: 1, paddingVertical: high, paddingHorizontal: 0 }} />)}</View>;
}
