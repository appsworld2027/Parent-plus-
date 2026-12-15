// V4+ W4 lane L12: "Need a different time?" screen (requirements 4.07, 4.10; prototype screen `cancel`). Presentation
// only: suggestions and the preview come from scheduleChangeModel (engines in lane L6). Nothing is created or saved here:
// choosing a suggestion hands it to `onChoose`, and the caller's existing save flow asks the coach to confirm. Renders
// nothing unless the personalised space is on (the mount passes personalisedSpaceEnabled(...) as `enabled`).
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text, TextInput } from '../ui/Typography';
import type { ReplacementSlot } from './replacementSlots';
import { scheduleChangeModel, WEEKDAYS, type ScheduleChangeInput } from './scheduleChangeModelV4plus';

const TAP = 44;
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
export type ScheduleChangeV4plusProps = { enabled: boolean; theme: CoachTheme; input: ScheduleChangeInput; onChoose: (slot: ReplacementSlot) => void };

function Card({ theme, title, children }: { theme: CoachTheme; title: string; children: React.ReactNode }) {
  return <View style={{ borderRadius: 16, marginTop: 12, padding: 14, gap: 8, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.raised }}>
    <Text accessibilityRole="header" aria-level={2} style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{title}</Text>
    {children}
  </View>;
}
const Line = ({ theme, children, strong }: { theme: CoachTheme; children: React.ReactNode; strong?: boolean }) =>
  <Text style={{ color: strong ? theme.text : theme.muted, fontSize: 13, lineHeight: 18, fontWeight: strong ? '700' : '400' }}>{children}</Text>;

export function ScheduleChangeV4plus({ enabled, theme, input, onChoose }: ScheduleChangeV4plusProps) {
  const [toWeekday, setToWeekday] = useState<number | null>(null);
  const [toTime, setToTime] = useState<string | null>(null);
  const [mode, setMode] = useState<'move' | 'add'>('move');
  if (!enabled) return null;
  const base = scheduleChangeModel(input, null);
  const m = toWeekday === null ? base : scheduleChangeModel(input, { mode, toWeekday, toTime: toTime ?? base.time ?? undefined });
  const radio = (label: string, on: boolean, onPress: () => void, text: string) =>
    <Pressable key={label} role="radio" aria-checked={on} aria-label={label} onPress={onPress}
      style={{ minHeight: TAP, minWidth: TAP, borderRadius: 12, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center',
        backgroundColor: on ? theme.accent : theme.raised }}>
      <Text style={{ color: on ? theme.onAccent : theme.text, fontSize: 13, fontWeight: '700' }}>{text}</Text>
    </Pressable>;

  return <View style={{ padding: 16, backgroundColor: theme.base }}>
    <Text accessibilityRole="header" aria-level={1} style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>{m.title}</Text>
    {m.missing ? <Line theme={theme}>{m.missing}</Line> : <>
      <Line theme={theme} strong>{m.classLine}</Line>
      <Card theme={theme} title={m.slotsTitle}>
        {m.slotsEmpty ? <Line theme={theme}>{m.slotsEmpty}</Line> : m.slots.map(s =>
          <Pressable key={s.date} accessibilityRole="button" aria-label={`Choose ${s.label} (${s.note})`} onPress={() => onChoose(s)}
            style={{ minHeight: TAP, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: theme.raised }}>
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: '700' }}>{s.label}</Text>
          </Pressable>)}
        <Line theme={theme}>{m.slotsNote}</Line>
      </Card>
      <Card theme={theme} title={m.previewTitle}>
        <View role="radiogroup" aria-label="What to preview" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {radio('Move this class', mode === 'move', () => setMode('move'), 'Move this class')}
          {radio('Add a day', mode === 'add', () => setMode('add'), 'Add a day')}
        </View>
        <View role="radiogroup" aria-label="Day for the preview" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ORDER.map(d => radio(`Preview on ${WEEKDAYS[d]}`, toWeekday === d, () => setToWeekday(d), WEEKDAYS[d].slice(0, 3)))}
        </View>
        <TextInput aria-label="Time for the preview" value={toTime ?? base.time ?? ''} onChangeText={setToTime} placeholder="HH:MM"
          style={{ minHeight: TAP, borderRadius: 12, paddingHorizontal: 12, color: theme.text, backgroundColor: theme.raised }} />
        <View aria-live="polite">
          {!m.preview ? <Line theme={theme}>{m.previewPrompt}</Line>
            : !m.preview.ok ? <Line theme={theme} strong>{m.preview.error}</Line>
            : <>
              {m.preview.lines.map(l => <Line theme={theme} strong key={l}>{l}</Line>)}
              {m.preview.clashes.map(c => <Line theme={theme} key={c}>{c}</Line>)}
              {m.preview.noClash ? <Line theme={theme}>{m.preview.noClash}</Line> : null}
            </>}
        </View>
        <Line theme={theme}>{m.previewNote}</Line>
      </Card>
    </>}
  </View>;
}
