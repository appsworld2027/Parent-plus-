// V4+ 15.08 (UI): "Start from a template" on the add-batch form. Lists the coach's saved batch templates (device-only, src/curriculum)
// and hands the picked one to the form, which fills the name (if empty) and room. Nothing is created here. Renders nothing unless the shared
// personalisedSpace flag is on, there is at least one template and the store could be read (fail closed).
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSpaceFlag } from './SpaceFlag';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { loadTemplates, type BatchTemplate, type TemplateKV } from '../../curriculum';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const templateLine = (t: BatchTemplate) => `${t.weekdays.length ? t.weekdays.map(d => DAYS[d]).join(', ') : 'Days to choose'} · ${t.startTime} · ${t.minutes} min${t.room ? ` · ${t.room}` : ''}`;

export function BatchTemplatePicker({ academy, kv, disabled, onPick }: { academy: string; kv: TemplateKV; disabled?: boolean; onPick: (t: BatchTemplate) => void }) {
  const flag = useSpaceFlag();
  const [list, setList] = useState<BatchTemplate[]>([]);
  useEffect(() => {
    let live = true;
    if (flag.enabled) loadTemplates(kv, academy).then(t => { if (live) setList(t); }, () => { if (live) setList([]); });
    return () => { live = false; };
  }, [flag.enabled, academy]);
  if (!flag.ready || !flag.enabled || !list.length) return null;
  return <View style={s.box}>
    <Text accessibilityRole="header" style={s.title}>Start from a template</Text>
    <Text style={s.sub}>Fills the name and room. You choose the classes and save.</Text>
    {list.map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Use template ${t.name}`} disabled={disabled} onPress={() => onPick(t)} style={s.row}>
      <Text style={s.rowTitle}>{t.name}</Text><Text style={s.sub}>{templateLine(t)}</Text>
    </Pressable>)}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 6, marginBottom: 6 }, title: { color: c.white, fontSize: 14, fontWeight: '800' }, sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  row: { minHeight: 44, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: c.raised, justifyContent: 'center' }, rowTitle: { color: c.white, fontSize: 13.5, fontWeight: '700' },
});
