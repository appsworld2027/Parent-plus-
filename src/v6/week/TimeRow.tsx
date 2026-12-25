// The one way a class time is set (V6-R-61, 62): a box that opens a row with the hour, the minutes in fives and AM or PM. Used in the manual form and in the class sheet.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, TextInput, View, type ViewStyle } from 'react-native';
import { T, Tap, useFace } from '../../ui/v6/kit';
import { SHEET, useBack } from '../../ui/v6/back';
import { useLook } from '../../ui/v6/look';
import { clockText, pickTime } from './clash';
import { DAYS, type Day } from './week';
import { dayText } from './text';

const WEB = Platform.OS === 'web';
const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
type Box = { focus: () => void };
const node = (x: unknown) => x as HTMLElement | null;

/** What the box and its row share. `onPick` gets "HH:MM". */
export function useTimeRow(value: string, onPick: (time: string) => void) {
  const [open, setOpen] = useState(false), box = useRef<Box | null>(null), row = useRef<React.ComponentRef<typeof View>>(null);
  const close = (back = false) => { setOpen(false); if (back) box.current?.focus(); };
  const toggle = () => { if (open) return close(true); if (!value) onPick(pickTime('', 'open', '')); setOpen(true); };
  useBack(SHEET, open ? () => close(true) : undefined);
  // It closes as soon as the finger or the keyboard is somewhere else, and keeps what was picked (V6-R-62). Escape closes only the row, not the sheet it may stand in.
  useEffect(() => {
    if (!open || !WEB) return;
    node(row.current)?.scrollIntoView?.({ block: 'nearest' });
    const elsewhere = (e: Event) => { const at = e.target as Node; if (!node(row.current)?.contains(at) && at !== box.current as unknown) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.stopPropagation(); close(true); };
    document.addEventListener('pointerdown', elsewhere); document.addEventListener('focusin', elsewhere); document.addEventListener('keyup', escape, true);
    return () => { document.removeEventListener('pointerdown', elsewhere); document.removeEventListener('focusin', elsewhere); document.removeEventListener('keyup', escape, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- only while it is open
  return { value, onPick, open, box, row, toggle, close };
}
type Row = ReturnType<typeof useTimeRow>;

/** The box: it shows the time, and a tap opens the row. Nobody types in it. */
export function TimeBox({ time }: { time: Row }) {
  const { t, c, scale } = useLook(), family = useFace(), shown = time.value && clockText(time.value), shape: ViewStyle = { width: 92, height: 43.6, borderWidth: 1, borderRadius: 14, borderColor: time.open ? c.main : c.line, backgroundColor: c.field, paddingHorizontal: 10, justifyContent: 'center' };
  if (!WEB) return <Pressable ref={time.box as never} accessibilityRole="button" accessibilityLabel={shown ? t('b_schedule.time-opens-now', { time: shown }) : t('b_schedule.time-opens')} accessibilityState={{ expanded: time.open }} onPress={time.toggle} style={shape}><T color={shown ? c.ink : c.placeholder}>{shown || t('b_schedule.time-box')}</T></Pressable>;
  const web = { readOnly: true, 'aria-haspopup': true, 'aria-expanded': time.open, onClick: time.toggle, onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); time.toggle(); } } as object;
  return <TextInput ref={time.box as never} accessibilityLabel={t('b_schedule.time-opens')} placeholder={t('b_schedule.time-box')} placeholderTextColor={c.placeholder} value={shown} {...web} style={[shape, { color: c.ink, fontSize: 14 * scale, fontFamily: family, cursor: 'pointer' } as never]} />;
}
/** V6's own list boxes in a browser. A phone's app shows the values themselves under the row's button. */
function Choice({ label, values, value, onChange }: { label: string; values: readonly string[]; value: string; onChange: (v: string) => void }) {
  const { c, scale } = useLook(), family = useFace(), [open, setOpen] = useState(false);
  if (WEB) return <select aria-label={label} value={values.includes(value) ? value : ''} onChange={e => onChange(e.target.value)} style={{ fontFamily: family, fontSize: 14 * scale, lineHeight: 1.4, color: c.ink, backgroundColor: c.list, border: `1px solid ${c.line}`, borderRadius: 10, padding: '6px 8px', minHeight: 36, width: 'auto', flex: 'none' }}>
    {!values.includes(value) && <option value="" hidden>{value}</option>}{values.map(v => <option key={v} value={v} style={{ color: c.ink, backgroundColor: c.list }}>{v}</option>)}</select>;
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
    {(['AM', 'PM'] as const).map(x => <Plate key={x} title={t(x === 'AM' ? 'b_schedule.am' : 'b_schedule.pm')} on={pm === (x === 'PM')} onPress={() => time.onPick(pickTime(time.value, 'half', x))} style={{ minWidth: 44, paddingVertical: 7, paddingHorizontal: roomy }} />)}
  </View>;
}
/** A chip without the space V6's lists of chips have around them. */
function Plate({ title, on, onPress, style }: { title: string; on: boolean; onPress: () => void; style: ViewStyle }) {
  const { c } = useLook(); return <Tap reach={{ top: 5.5, right: 1.5, bottom: 5.5, left: 1.5 }} aria-pressed={on} accessibilityLabel={title} onPress={onPress} style={{ minWidth: 0, minHeight: 33.5, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip, ...style }}><T size={12.5} weight={600} color={on ? c.onAccent : c.ink} numberOfLines={1}>{title}</T></Tap>;
}
/** The seven days beside each other, whatever the phone's width. */
export function DayRow({ days, onChange, top = 6, high = 7 }: { days: readonly Day[]; onChange: (days: Day[]) => void; top?: number; high?: number }) {
  const { lib, t } = useLook();
  return <View role="group" accessibilityLabel={t('cap.days-label')} style={{ flexDirection: 'row', gap: 4, marginTop: top }}>{DAYS.map(d => <Plate key={d} title={dayText(lib, d)} on={days.includes(d)} onPress={() => onChange(DAYS.filter(x => x === d ? !days.includes(d) : days.includes(x)))} style={{ flex: 1, paddingVertical: high, paddingHorizontal: 0 }} />)}</View>;
}
